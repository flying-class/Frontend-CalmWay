import styles from './ClassDetailPage.module.css'

import {
  ArrowLeft,
  Award,
  Bell,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleCheck,
  Clock3,
  Filter,
  Info,
  Paperclip,
  PlayCircle,
  Search,
  TriangleAlert,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { getClass } from '@entities/class'
import { listLessons, updateLesson } from '@entities/lesson'
import { listNotifications, listUserNotifications, markNotificationRead, type NotificationEntity } from '@entities/notification'
import { getUser } from '@entities/user'
import { HttpError } from '@shared/api'
import { clearAuthSession, getAuthUserId } from '@shared/lib/authSession'
import {
  applyNotificationDeepLinkEffects,
  buildNotificationDeepLinkNavigation,
  persistPendingNotificationDeepLink,
} from '@shared/lib/notificationDeepLink'
import { pickFirstNumber, pickFirstString } from '@shared/lib/pick'
import { useNotificationDeepLink } from '@shared/hooks/useNotificationDeepLink'
import { DashboardFooter } from '@widgets/footer/ui/DashboardFooter'
import { Sidebar } from '@widgets/sidebar/ui/Sidebar'

type LessonItem = {
  id: string
  title: string
  duration: string
  durationSeconds: number
  isDone?: boolean
  hasAttachment?: boolean
  isVideo?: boolean
  playerUrl?: string
  fallbackUrl?: string
  progressPercent: number
  actionLabel: 'Phát lại' | 'Tiếp tục'
  actionVariant: 'muted' | 'primary'
}

type ChapterItem = {
  id: string
  title: string
  lessonsLabel: string
  progressPercent: number
  lessons?: LessonItem[]
}

type YouTubePlayer = {
  destroy: () => void
  getCurrentTime: () => number
  getDuration: () => number
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string,
        options: {
          events?: {
            onReady?: () => void
            onStateChange?: (event: { data: number }) => void
            onError?: (event: { data: number }) => void
          }
        },
      ) => YouTubePlayer
      PlayerState?: {
        PLAYING: number
        PAUSED: number
        ENDED: number
      }
    }
    onYouTubeIframeAPIReady?: () => void
  }
}

const DEFAULT_COURSE_TITLE = '[S3] - LUYỆN ĐỀ THI THỬ TN THPT & ĐH - MÔN VẬT LÍ - CÔ VIDEO CHỮA - CÔ NGUYỄN THỊ LOAN - NĂM 2026'
const PLAYER_IFRAME_ID = 'lesson-youtube-player'
const YOUTUBE_WATCHED_DONE_THRESHOLD = 90

let youtubeApiReadyPromise: Promise<void> | null = null

function ensureYouTubeIframeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve()
  if (youtubeApiReadyPromise) return youtubeApiReadyPromise

  youtubeApiReadyPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>('script[data-youtube-iframe-api="1"]')
    if (!existingScript) {
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.dataset.youtubeIframeApi = '1'
      script.onerror = () => reject(new Error('Không tải được YouTube IFrame API.'))
      document.head.appendChild(script)
    }

    window.onYouTubeIframeAPIReady = () => {
      resolve()
    }
  })

  return youtubeApiReadyPromise
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function readLessonClassId(lesson: unknown): string | undefined {
  const direct = pickFirstString(lesson, ['classId', 'class_id'])
  if (direct) return direct
  return pickFirstString(toRecord(lesson).class, ['id', '_id'])
}

function readChapterOrder(lesson: unknown): number {
  return pickFirstNumber(lesson, ['chapterOrder', 'moduleOrder', 'order']) ?? 999
}

function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const hh = Math.floor(safeSeconds / 3600)
  const mm = Math.floor((safeSeconds % 3600) / 60)
  const ss = safeSeconds % 60

  if (hh > 0) return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
}

function parseDurationSeconds(lesson: unknown): number {
  const directSeconds = pickFirstNumber(lesson, ['durationSeconds', 'duration', 'videoDuration', 'length'])
  if (typeof directSeconds === 'number' && Number.isFinite(directSeconds)) return Math.max(0, Math.floor(directSeconds))

  const raw = pickFirstString(lesson, ['durationLabel', 'durationText'])
  if (!raw) return 0

  const parts = raw.split(':').map((item) => Number(item.trim()))
  if (parts.some((value) => Number.isNaN(value))) return 0
  if (parts.length === 2) return parts[0] * 60 + parts[1]
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  return 0
}

function isLessonDone(lesson: unknown): boolean {
  const record = toRecord(lesson)
  const status = pickFirstString(lesson, ['status', 'state'])?.toLowerCase()
  const byStatus = status === 'completed' || status === 'done' || status === 'finished'
  const flags = [record.isCompleted, record.completed, record.done]
  const byFlag = flags.some((value) => value === true || value === 1 || value === 'true' || value === '1')
  return byStatus || byFlag
}

function ensureYouTubePlayerUrl(rawPlayerUrl: string): string {
  try {
    const url = new URL(rawPlayerUrl)
    if (!url.searchParams.has('enablejsapi')) url.searchParams.set('enablejsapi', '1')
    if (!url.searchParams.has('origin')) url.searchParams.set('origin', window.location.origin)
    if (!url.searchParams.has('rel')) url.searchParams.set('rel', '0')
    if (!url.searchParams.has('modestbranding')) url.searchParams.set('modestbranding', '1')
    return url.toString()
  } catch {
    return rawPlayerUrl
  }
}

function readVideoMessage(error: unknown): string {
  if (error instanceof HttpError) {
    const body = toRecord(error.body)
    const message = body.message
    if (typeof message === 'string') return message
    if (Array.isArray(message)) {
      const first = message.find((item) => typeof item === 'string')
      if (typeof first === 'string') return first
    }
  }

  if (error instanceof Error) return error.message
  return 'Không tải được dữ liệu bài học.'
}

function isInvalidVideoLinkMessage(message: string): boolean {
  const normalized = message.toLowerCase()
  return normalized.includes('invalid') && (
    normalized.includes('youtube') ||
    normalized.includes('video') ||
    normalized.includes('url') ||
    normalized.includes('link')
  )
}

function isTeacher(currentUser: unknown): boolean {
  const role = pickFirstString(currentUser, ['role', 'userRole'])?.toLowerCase()
  if (!role) return false
  return role.includes('teacher') || role.includes('admin') || role.includes('instructor')
}

function readPlaybackSeconds(lessonId: string): number {
  try {
    const raw = window.sessionStorage.getItem(`lesson-playback:${lessonId}`)
    if (!raw) return 0
    const value = Number(raw)
    return Number.isFinite(value) ? Math.max(0, value) : 0
  } catch {
    return 0
  }
}

function savePlaybackSeconds(lessonId: string, seconds: number) {
  try {
    window.sessionStorage.setItem(`lesson-playback:${lessonId}`, String(Math.max(0, Math.floor(seconds))))
  } catch {
    // Ignore storage errors to avoid breaking playback.
  }
}

export function ClassDetailPage() {
  const navigate = useNavigate()
  const { classId = '' } = useParams()
  useNotificationDeepLink()

  const [courseTitle, setCourseTitle] = useState(DEFAULT_COURSE_TITLE)
  const [teacherName, setTeacherName] = useState('Giáo viên')
  const [chapters, setChapters] = useState<ChapterItem[]>([])
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)
  const [videoError, setVideoError] = useState<string | null>(null)
  const [teacherVideoNotice, setTeacherVideoNotice] = useState<string | null>(null)
  const [loadingLessons, setLoadingLessons] = useState(true)
  const [lessonKeyword, setLessonKeyword] = useState('')
  const [expandedChapterId, setExpandedChapterId] = useState<string>('')
  const [currentUser, setCurrentUser] = useState<unknown>(null)
  const [notifications, setNotifications] = useState<NotificationEntity[]>([])
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [notificationTab, setNotificationTab] = useState<'all' | 'unread'>('all')
  const notificationPopoverRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YouTubePlayer | null>(null)
  const progressIntervalRef = useRef<number | null>(null)

  const unreadCount = useMemo(() => notifications.filter((item) => !item.isRead).length, [notifications])
  const visibleNotifications = useMemo(() => {
    return notificationTab === 'unread' ? notifications.filter((item) => !item.isRead) : notifications
  }, [notifications, notificationTab])

  const readNotificationId = (item: NotificationEntity, index: number): string => {
    return pickFirstString(item, ['id', '_id']) ?? `notification-${index}`
  }

  const readNotificationMessage = (item: NotificationEntity): string => {
    return (
      pickFirstString(item, ['message', 'content', 'body']) ??
      pickFirstString(item, ['title']) ??
      'Không có nội dung thông báo.'
    )
  }

  const activeLesson = useMemo(() => {
    if (!selectedLessonId) return null
    for (const chapter of chapters) {
      const found = chapter.lessons?.find((lesson) => lesson.id === selectedLessonId)
      if (found) return found
    }
    return null
  }, [chapters, selectedLessonId])

  const isTeacherUser = useMemo(() => isTeacher(currentUser), [currentUser])

  const totalProgressPercent = useMemo(() => {
    const lessonList = chapters.flatMap((chapter) => chapter.lessons ?? [])
    if (lessonList.length === 0) return 0
    const sum = lessonList.reduce((total, lesson) => total + lesson.progressPercent, 0)
    return Math.round(sum / lessonList.length)
  }, [chapters])

  const completedLessons = useMemo(() => {
    const lessonList = chapters.flatMap((chapter) => chapter.lessons ?? [])
    return lessonList.filter((lesson) => lesson.progressPercent >= YOUTUBE_WATCHED_DONE_THRESHOLD || lesson.isDone).length
  }, [chapters])

  const totalLessons = useMemo(() => chapters.flatMap((chapter) => chapter.lessons ?? []).length, [chapters])

  useEffect(() => {
    const currentUserId = getAuthUserId()
    if (!currentUserId) return

    const controller = new AbortController()

    getUser(currentUserId, controller.signal)
      .then((data) => setCurrentUser(data))
      .catch((error) => {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.warn('Fetch current user failed:', error)
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!classId) {
      setLoadingLessons(false)
      return
    }

    const controller = new AbortController()

    const fetchClassDetail = async () => {
      setLoadingLessons(true)
      setVideoError(null)

      try {
        const [classItem, lessonItems] = await Promise.all([
          getClass(classId, controller.signal),
          listLessons(controller.signal),
        ])

        setCourseTitle(
          pickFirstString(classItem, ['name', 'title', 'className']) ?? DEFAULT_COURSE_TITLE,
        )

        setTeacherName(
          pickFirstString(classItem, ['teacherName', 'instructorName']) ??
            pickFirstString(toRecord(classItem).teacher, ['name', 'fullName']) ??
            'Giáo viên',
        )

        const lessonsOfClass = lessonItems.filter((lesson) => readLessonClassId(lesson) === classId)

        const grouped = new Map<
          string,
          { title: string; order: number; lessons: LessonItem[] }
        >()

        lessonsOfClass.forEach((lesson, index) => {
          const lessonRecord = toRecord(lesson)
          const chapterRecord = toRecord(lessonRecord.chapter)

          const chapterId =
            pickFirstString(lesson, ['chapterId', 'moduleId']) ??
            pickFirstString(chapterRecord, ['id', '_id']) ??
            'chapter-default'

          const chapterTitle =
            pickFirstString(lesson, ['chapterName', 'moduleName']) ??
            pickFirstString(chapterRecord, ['name', 'title']) ??
            'Nội dung khóa học'

          const videoRecord = toRecord(lessonRecord.video)
          const fallbackUrl =
            pickFirstString(lesson, ['url', 'videoUrl', 'youtubeUrl']) ??
            pickFirstString(videoRecord, ['url', 'youtubeUrl', 'watchUrl'])

          const playerUrlRaw = pickFirstString(videoRecord, ['playerUrl'])
          const playerUrl = playerUrlRaw ? ensureYouTubePlayerUrl(playerUrlRaw) : undefined

          const lessonType = pickFirstString(lesson, ['type', 'lessonType', 'contentType'])?.toLowerCase() ?? ''
          const isVideo = lessonType.includes('video') || !!playerUrl || !!fallbackUrl
          const done = isLessonDone(lesson)
          const durationSeconds = parseDurationSeconds(lesson)
          const watchedSeconds = readPlaybackSeconds(pickFirstString(lesson, ['id', '_id']) ?? `lesson-${index}`)
          const initialProgress =
            pickFirstNumber(lesson, ['progressPercent', 'watchedPercent', 'completion']) ??
            (durationSeconds > 0 ? Math.round((watchedSeconds / durationSeconds) * 100) : done ? 100 : 0)

          const lessonEntry: LessonItem = {
            id: pickFirstString(lesson, ['id', '_id']) ?? `lesson-${index}`,
            title: pickFirstString(lesson, ['name', 'title', 'lessonName']) ?? `Bài học ${index + 1}`,
            duration: formatDuration(durationSeconds),
            durationSeconds,
            isDone: done,
            hasAttachment:
              Boolean(lessonRecord.attachmentUrl) ||
              Boolean(lessonRecord.materialUrl) ||
              (Array.isArray(lessonRecord.attachments) && lessonRecord.attachments.length > 0),
            isVideo,
            playerUrl,
            fallbackUrl,
            progressPercent: Math.max(0, Math.min(100, Math.round(initialProgress))),
            actionLabel: done ? 'Phát lại' : 'Tiếp tục',
            actionVariant: done ? 'muted' : 'primary',
          }

          const current = grouped.get(chapterId)
          if (current) {
            current.lessons.push(lessonEntry)
            return
          }

          grouped.set(chapterId, {
            title: chapterTitle,
            order: readChapterOrder(lesson),
            lessons: [lessonEntry],
          })
        })

        const mappedChapters = Array.from(grouped.entries())
          .sort((a, b) => a[1].order - b[1].order)
          .map(([id, value], index) => {
            const progressSum = value.lessons.reduce((sum, item) => sum + item.progressPercent, 0)
            const progressPercent = value.lessons.length > 0 ? Math.round(progressSum / value.lessons.length) : 0

            return {
              id,
              title: value.title.startsWith('Chương') ? value.title : `Chương ${index + 1}: ${value.title}`,
              lessonsLabel: `${value.lessons.length} bài học`,
              progressPercent,
              lessons: value.lessons,
            } satisfies ChapterItem
          })

        setChapters(mappedChapters)

        const defaultExpanded = mappedChapters[0]?.id ?? ''
        const firstVideoLesson = mappedChapters
          .flatMap((chapter) => chapter.lessons ?? [])
          .find((lesson) => lesson.isVideo)

        setExpandedChapterId(defaultExpanded)
        setSelectedLessonId(firstVideoLesson?.id ?? mappedChapters[0]?.lessons?.[0]?.id ?? null)
      } catch (error) {
        const backendMessage = readVideoMessage(error)
        setVideoError(backendMessage)

        if (isTeacherUser && isInvalidVideoLinkMessage(backendMessage)) {
          setTeacherVideoNotice('Một hoặc nhiều liên kết video YouTube không hợp lệ. Vui lòng kiểm tra lại URL trong bài học.')
        }
      } finally {
        setLoadingLessons(false)
      }
    }

    fetchClassDetail()
    return () => controller.abort()
  }, [classId, isTeacherUser])

  useEffect(() => {
    if (!isNotificationOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (notificationPopoverRef.current?.contains(target)) return
      setIsNotificationOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isNotificationOpen])

  useEffect(() => {
    const controller = new AbortController()
    const currentUserId = getAuthUserId()

    const fetchNotifications = async () => {
      try {
        const data = currentUserId
          ? await listUserNotifications(currentUserId, controller.signal)
          : await listNotifications(controller.signal)
        setNotifications(data)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.warn('Fetch notifications failed:', error)
      }
    }

    fetchNotifications()
    return () => controller.abort()
  }, [])

  const profileName = useMemo(
    () => pickFirstString(currentUser, ['fullName', 'name', 'displayName']) ?? 'Nguyễn Văn A',
    [currentUser],
  )

  const profileClass = useMemo(
    () => pickFirstString(currentUser, ['className', 'gradeLabel']) ?? 'Học sinh lớp 12',
    [currentUser],
  )

  const filteredChapters = useMemo(() => {
    const normalized = lessonKeyword.trim().toLowerCase()
    if (!normalized) return chapters

    return chapters
      .map((chapter) => {
        if (!chapter.lessons) {
          return chapter.title.toLowerCase().includes(normalized) ? chapter : null
        }

        const nextLessons = chapter.lessons.filter((lesson) => lesson.title.toLowerCase().includes(normalized))
        if (nextLessons.length > 0 || chapter.title.toLowerCase().includes(normalized)) {
          return { ...chapter, lessons: nextLessons.length > 0 ? nextLessons : chapter.lessons }
        }

        return null
      })
      .filter(Boolean) as ChapterItem[]
  }, [chapters, lessonKeyword])

  useEffect(() => {
    if (!activeLesson?.playerUrl || !activeLesson.id) {
      if (progressIntervalRef.current) {
        window.clearInterval(progressIntervalRef.current)
        progressIntervalRef.current = null
      }
      playerRef.current?.destroy()
      playerRef.current = null
      return
    }

    let cancelled = false

    const syncProgress = async () => {
      const player = playerRef.current
      if (!player) return

      const duration = Math.max(1, Math.floor(player.getDuration() || activeLesson.durationSeconds || 1))
      const currentTime = Math.max(0, Math.floor(player.getCurrentTime() || 0))
      savePlaybackSeconds(activeLesson.id, currentTime)

      const percent = Math.max(0, Math.min(100, Math.round((currentTime / duration) * 100)))

      setChapters((prev) =>
        prev.map((chapter) => {
          if (!chapter.lessons) return chapter
          const nextLessons = chapter.lessons.map((lesson) => {
            if (lesson.id !== activeLesson.id) return lesson
            const done = percent >= YOUTUBE_WATCHED_DONE_THRESHOLD
            return {
              ...lesson,
              progressPercent: percent,
              isDone: done,
              actionLabel: done ? ('Phát lại' as const) : ('Tiếp tục' as const),
              actionVariant: done ? ('muted' as const) : ('primary' as const),
            }
          })
          const chapterProgress = nextLessons.length > 0
            ? Math.round(nextLessons.reduce((sum, item) => sum + item.progressPercent, 0) / nextLessons.length)
            : 0
          return {
            ...chapter,
            lessons: nextLessons,
            progressPercent: chapterProgress,
          }
        }),
      )

      try {
        await updateLesson(activeLesson.id, {
          watchedSeconds: currentTime,
          watchedPercent: percent,
          isCompleted: percent >= YOUTUBE_WATCHED_DONE_THRESHOLD,
        })
      } catch {
        // Backend may not support progress fields in every environment.
      }
    }

    const initPlayer = async () => {
      try {
        await ensureYouTubeIframeApi()
        if (cancelled || !window.YT?.Player) return

        playerRef.current?.destroy()
        playerRef.current = new window.YT.Player(PLAYER_IFRAME_ID, {
          events: {
            onReady: () => {
              const resumeSeconds = readPlaybackSeconds(activeLesson.id)
              if (resumeSeconds > 0) {
                playerRef.current?.seekTo(resumeSeconds, true)
              }
            },
            onStateChange: (event) => {
              const state = event.data
              const ytState = window.YT?.PlayerState
              if (!ytState) return

              if (state === ytState.PLAYING) {
                if (progressIntervalRef.current) window.clearInterval(progressIntervalRef.current)
                progressIntervalRef.current = window.setInterval(() => {
                  void syncProgress()
                }, 4000)
              }

              if (state === ytState.PAUSED || state === ytState.ENDED) {
                if (progressIntervalRef.current) {
                  window.clearInterval(progressIntervalRef.current)
                  progressIntervalRef.current = null
                }
                void syncProgress()
              }
            },
            onError: () => {
              setVideoError('Không phát được video YouTube. Vui lòng kiểm tra lại playerUrl của bài học.')
              if (isTeacherUser) {
                setTeacherVideoNotice('Liên kết playerUrl YouTube không hợp lệ. Giáo viên vui lòng cập nhật lại URL video.')
              }
            },
          },
        })
      } catch {
        setVideoError('Không tải được trình phát YouTube. Vui lòng thử lại sau.')
      }
    }

    void initPlayer()

    return () => {
      cancelled = true
      if (progressIntervalRef.current) {
        window.clearInterval(progressIntervalRef.current)
        progressIntervalRef.current = null
      }
      playerRef.current?.destroy()
      playerRef.current = null
    }
  }, [activeLesson?.id, activeLesson?.playerUrl, activeLesson?.durationSeconds, isTeacherUser])

  const handleNotificationClick = async (item: NotificationEntity, index: number) => {
    const id = readNotificationId(item, index)
    const deepLink = buildNotificationDeepLinkNavigation(item)

    if (id && !item.isRead) {
      try {
        await markNotificationRead(id)
        setNotifications((prev) =>
          prev.map((entry, idx) => (readNotificationId(entry, idx) === id ? { ...entry, isRead: true } : entry)),
        )
      } catch (error) {
        console.error('Mark notification read FAILED:', error)
      }
    }

    setIsNotificationOpen(false)
    if (!deepLink) return

    persistPendingNotificationDeepLink(deepLink.payload)

    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (currentUrl === deepLink.to) {
      applyNotificationDeepLinkEffects(deepLink.payload)
      return
    }

    navigate(deepLink.to, { state: { notificationOpen: deepLink.payload } })
  }

  return (
    <div className={styles.page}>
      <Sidebar
        activeItem="courses"
        onDashboard={() => navigate('/')}
        onCourses={() => navigate('/classes')}
        onSubjects={() => navigate('/subjects')}
        onSettings={() => navigate('/settings')}
        onLogout={() => {
          clearAuthSession()
          navigate('/login')
        }}
      />

      <header className={styles.container}>
        <label className={styles.textbox}>
          <Search className={`${styles.icon} ${styles.leftIcon}`} />
          <input type="text" placeholder="Tìm kiếm môn học, khóa học..." />
        </label>

        <div className={styles.bellWrap} ref={notificationPopoverRef}>
          <button type="button" className={styles.bellButton} aria-label="Thông báo" onClick={() => setIsNotificationOpen((prev) => !prev)}>
            <Bell className={styles.icon} />
            {unreadCount > 0 && (
              <span className={styles.bellBadge}>{unreadCount > 99 ? '99+' : unreadCount}</span>
            )}
          </button>
          {isNotificationOpen && (
            <aside className={styles.notificationPopover}>
              <div className={styles.notificationTabs}>
                <button
                  type="button"
                  className={`${styles.notificationTab} ${notificationTab === 'all' ? styles.notificationTabActive : ''}`}
                  onClick={() => setNotificationTab('all')}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  className={`${styles.notificationTab} ${notificationTab === 'unread' ? styles.notificationTabActive : ''}`}
                  onClick={() => setNotificationTab('unread')}
                >
                  Chưa đọc
                </button>
              </div>
              <div className={styles.notificationHeader}>Thông báo</div>
              <div className={styles.notificationDivider} />

              <div className={styles.notificationList}>
                {visibleNotifications.map((item, index) => (
                  <button
                    key={readNotificationId(item, index)}
                    className={`${styles.notificationItem} ${item.isRead ? styles.notificationItemRead : ''}`}
                    type="button"
                    onClick={() => handleNotificationClick(item, index)}
                  >
                    <Award className={styles.notificationIcon} />
                    <span>{readNotificationMessage(item)}</span>
                  </button>
                ))}

                {visibleNotifications.length === 0 && (
                  <p className={styles.notificationEmpty}>Chưa có thông báo mới.</p>
                )}
              </div>
            </aside>
          )}
        </div>
        {unreadCount > 0 && <span className={styles.rectangle} />}

        <div className={styles.line} />

        <div className={styles.profile}>
          <div className={styles.textPrimary}>{profileName}</div>
          <div className={styles.textSecondary}>{profileClass}</div>

          <div className={`${styles.avatar} ${styles.active}`}>
            <img src="/vite.svg" alt="Avatar" />
            <span className={styles.badge} />
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <button type="button" className={styles.backButton} onClick={() => navigate('/classes')}>
          <ArrowLeft size={16} /> Quay lại lớp học
        </button>

        <h1 className={styles.pageTitle}>{courseTitle}</h1>

        <div className={styles.lessonToolbar}>
          <label className={styles.lessonSearch}>
            <Search className={`${styles.icon} ${styles.lessonSearchIcon}`} />
            <input
              type="text"
              value={lessonKeyword}
              placeholder="Tìm kiếm bài học..."
              onChange={(event) => setLessonKeyword(event.target.value)}
            />
          </label>

          <button type="button" className={styles.filterButton}>
            <Filter size={14} /> Lọc
          </button>
        </div>

        {teacherVideoNotice && (
          <div className={styles.teacherAlert}>
            <TriangleAlert size={16} /> {teacherVideoNotice}
          </div>
        )}

        {activeLesson?.isVideo && (
          <section className={styles.videoPanel}>
            <header className={styles.videoPanelHeader}>
              <h3>{activeLesson.title}</h3>
              <span>{activeLesson.duration}</span>
            </header>

            {activeLesson.playerUrl ? (
              <div className={styles.videoEmbedWrap}>
                <iframe
                  id={PLAYER_IFRAME_ID}
                  src={activeLesson.playerUrl}
                  title={activeLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            ) : activeLesson.fallbackUrl ? (
              <div className={styles.videoFallback}>
                <p>Bài học này đang dùng dữ liệu cũ, chưa có object video.playerUrl.</p>
                <a href={activeLesson.fallbackUrl} target="_blank" rel="noreferrer">
                  Mở video trên YouTube
                </a>
              </div>
            ) : (
              <div className={styles.videoFallback}>
                <p>Chưa có liên kết video cho bài học này.</p>
              </div>
            )}
          </section>
        )}

        {videoError && !loadingLessons && (
          <p className={styles.videoErrorText}>{videoError}</p>
        )}

        <section className={styles.chaptersColumn}>
          {filteredChapters.map((chapter) => {
            const isExpanded = chapter.id === expandedChapterId && Array.isArray(chapter.lessons)
            return (
              <article className={`${styles.chapterCard} ${isExpanded ? styles.chapterExpanded : ''}`} key={chapter.id}>
                <button
                  type="button"
                  className={styles.chapterHeader}
                  onClick={() => setExpandedChapterId((prev) => (prev === chapter.id ? '' : chapter.id))}
                >
                  <h3>{chapter.title}</h3>
                  <span className={styles.lessonTag}>{chapter.lessonsLabel}</span>
                  <div className={styles.chapterProgressTrack}>
                    <span style={{ width: `${chapter.progressPercent}%` }} />
                  </div>
                  <span className={styles.chapterPercent}>{chapter.progressPercent}%</span>
                  {isExpanded ? <ChevronDown className={styles.chevron} /> : <ChevronRight className={styles.chevron} />}
                </button>

                {isExpanded && (
                  <div className={styles.lessonList}>
                    {chapter.lessons?.map((lesson) => (
                      <div className={styles.lessonRow} key={lesson.id}>
                        {lesson.isDone ? <CircleCheck className={styles.doneIcon} /> : <Circle className={styles.todoIcon} />}

                        <div className={styles.lessonMeta}>
                          <p>{lesson.title}</p>
                          <div className={styles.lessonSubMeta}>
                            <Clock3 size={12} />
                            <span>{lesson.duration}</span>
                            {lesson.hasAttachment && (
                              <>
                                <Paperclip size={12} className={styles.paperclipIcon} />
                                <b>Tài liệu đi kèm</b>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          className={lesson.actionVariant === 'primary' ? styles.actionPrimary : styles.actionMuted}
                          onClick={() => {
                            setSelectedLessonId(lesson.id)
                            setVideoError(null)
                          }}
                        >
                          {lesson.actionLabel}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </section>

        <aside className={styles.progressCard}>
          <h2>Tiến độ khóa học</h2>
          <div className={styles.progressTopRow}>
            <span>Hoàn thành</span>
            <strong>{totalProgressPercent}%</strong>
          </div>
          <div className={styles.totalProgressTrack}>
            <span style={{ width: `${Math.max(0, Math.min(100, totalProgressPercent))}%` }} />
          </div>
          <p className={styles.progressHint}>Bạn đã hoàn thành {completedLessons}/{totalLessons} bài học trong khóa học này.</p>

          <div className={styles.teacherPanel}>
            <img
              src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120"
              alt="Giảng viên"
            />
            <small>GIẢNG VIÊN</small>
            <strong>{teacherName}</strong>
            <button
              type="button"
              className={styles.nextLessonButton}
              onClick={() => {
                const lessons = chapters.flatMap((chapter) => chapter.lessons ?? [])
                const next = lessons.find((lesson) => !lesson.isDone) ?? lessons[0]
                if (next) setSelectedLessonId(next.id)
              }}
            >
              <PlayCircle size={16} /> Học bài tiếp theo
            </button>
          </div>
        </aside>

        <aside className={styles.noticeCard}>
          <Info size={12} />
          <p>
            Đừng quên tham gia <b>Nhóm trao đổi</b> để thảo luận bài tập cùng các bạn khác nhé!
          </p>
        </aside>
      </main>

      <DashboardFooter />
    </div>
  )
}

export default ClassDetailPage
