import styles from './DashboardPage.module.css'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Award } from 'lucide-react'

import { getHealth } from '../../../shared/api'
import { listNotifications, listUserNotifications, markNotificationRead, type NotificationEntity } from '../../../entities/notification'
import { getUser, updateUser } from '../../../entities/user'
import { listClasses } from '../../../entities/class'
import { getClass } from '../../../entities/class'
import { listLessons } from '../../../entities/lesson'
import { getSubject } from '../../../entities/subject'
import { demoIds } from '../../../shared/constants/demoIds'
import { clearAuthSession, getAuthUserId } from '../../../shared/lib/authSession'
import {
  applyNotificationDeepLinkEffects,
  buildNotificationDeepLinkNavigation,
  persistPendingNotificationDeepLink,
} from '../../../shared/lib/notificationDeepLink'
import { useNotificationDeepLink } from '../../../shared/hooks/useNotificationDeepLink'

import { DashboardHeader } from '../../../widgets/header/ui/DashboardHeader'
import { DashboardFooter } from '../../../widgets/footer/ui/DashboardFooter'
import { Sidebar } from '../../../widgets/sidebar/ui/Sidebar'
import { StatsCard } from '../../../widgets/stats-card/ui/StatsCard'
import { CourseProgressCard } from '../../../widgets/course-progress-card/ui/CourseProgressCard'
import { RequiredActions } from '../../../widgets/required-actions/ui/RequiredActions'
import { ProfileSummaryCard } from '../../../widgets/profile-summary-card/ui/ProfileSummaryCard'
import { NotificationList } from '../../../widgets/notification-list/ui/NotificationList'

import { pickFirstNumber, pickFirstString } from '../../../shared/lib/pick'

type ActiveCourse = {
  id: string
  title: string
  meta: string
  progress: number
  image?: string
}

const DEFAULT_COURSE_IMAGE = '/vite.svg'

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function formatRelativeTime(value?: string): string {
  if (!value) return 'vừa xong'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const deltaMs = Date.now() - date.getTime()
  const minutes = Math.max(1, Math.floor(deltaMs / 60000))
  if (minutes < 60) return `${minutes} phút trước`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`

  const days = Math.floor(hours / 24)
  return `${days} ngày trước`
}

export function DashboardPage() {
  const navigate = useNavigate()
  useNotificationDeepLink()
  const [student, setStudent] = useState<unknown>(null)
  const [classEntity, setClassEntity] = useState<unknown>(null)
  const [subject, setSubject] = useState<unknown>(null)
  const [studentError, setStudentError] = useState<string | null>(null)
  const [activeCourses, setActiveCourses] = useState<ActiveCourse[]>([])
  const [notifications, setNotifications] = useState<NotificationEntity[]>([])
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [notificationTab, setNotificationTab] = useState<'all' | 'unread'>('all')
  const notificationPopoverRef = useRef<HTMLElement | null>(null)

  const isLoadingStudent = student === null && studentError === null

  const avatarUrl = pickFirstString(student, ['avatarUrl', 'avatar', 'photoUrl', 'imageUrl', 'url'])
  const unreadCount = notifications.filter((item) => !item.isRead).length
  const visibleNotifications = useMemo(() => {
    return notificationTab === 'unread'
      ? notifications.filter((item) => !item.isRead)
      : notifications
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

  useEffect(() => {
    const controller = new AbortController()

    console.info('DashboardPage mounted: calling /health')

    getHealth(controller.signal)
      .then((data) => {
        console.log('API /health OK:', data)
      })
      .catch((error) => {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('API /health FAILED:', error)
      })

    return () => controller.abort()
  }, [])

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
        console.error('Dashboard notifications fetch FAILED:', error)
      }
    }

    fetchNotifications()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    const currentUserId = getAuthUserId() ?? demoIds.studentAId

    console.info('DashboardPage: fetching user/class/subject', { studentId: currentUserId })

    const readNestedId = (obj: unknown, key: string): string | undefined => {
      if (!obj || typeof obj !== 'object') return undefined
      const parent = obj as Record<string, unknown>
      const nested = parent[key]
      if (!nested || typeof nested !== 'object') return undefined
      return pickFirstString(nested, ['id', '_id'])
    }

    const classHasUser = (classItem: unknown, userId: string): boolean => {
      const record = toRecord(classItem)
      const candidateLists: unknown[] = [
        record.studentIds,
        record.students,
        record.userIds,
        record.members,
        record.enrollments,
      ]

      return candidateLists.some((list) => {
        if (!Array.isArray(list)) return false
        return list.some((entry) => {
          if (typeof entry === 'string') return entry === userId
          const itemRecord = toRecord(entry)
          return (
            pickFirstString(itemRecord, ['id', '_id', 'userId', 'studentId']) === userId ||
            pickFirstString(itemRecord.user, ['id', '_id', 'userId']) === userId
          )
        })
      })
    }

    const readLessonClassId = (lessonItem: unknown): string | undefined => {
      const direct = pickFirstString(lessonItem, ['classId', 'class_id'])
      if (direct) return direct
      return pickFirstString(toRecord(lessonItem).class, ['id', '_id'])
    }

    const fetchDashboardData = async () => {
      let user: unknown

      try {
        user = await getUser(currentUserId, signal)
        setStudent(user)
        setStudentError(null)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('Dashboard user fetch FAILED:', error)
        setStudentError('Không tải được dữ liệu từ server')
        return
      }

      try {
        const [classList, lessonList] = await Promise.all([
          listClasses(signal),
          listLessons(signal),
        ])

        let userClasses = classList
        if (currentUserId) {
          const filtered = classList.filter((item) => classHasUser(item, currentUserId))
          if (filtered.length > 0) userClasses = filtered
        }

        const classIds = new Set(
          userClasses
            .map((item) => pickFirstString(item, ['id', '_id']))
            .filter(Boolean) as string[],
        )

        const lessonsByClass = new Map<string, unknown[]>()
        for (const lesson of lessonList) {
          const classId = readLessonClassId(lesson)
          if (!classId || !classIds.has(classId)) continue
          const list = lessonsByClass.get(classId) ?? []
          list.push(lesson)
          lessonsByClass.set(classId, list)
        }

        const courses: ActiveCourse[] = userClasses.map((item, index) => {
          const classId = pickFirstString(item, ['id', '_id']) ?? `class-${index}`
          const lessons = lessonsByClass.get(classId) ?? []
          const sortedLessons = [...lessons].sort((a, b) => {
            const aTime = new Date(pickFirstString(a, ['updatedAt', 'lastAccessedAt', 'createdAt']) ?? '').getTime()
            const bTime = new Date(pickFirstString(b, ['updatedAt', 'lastAccessedAt', 'createdAt']) ?? '').getTime()
            return bTime - aTime
          })
          const lastLesson = sortedLessons[0]

          const doneCount = lessons.filter((lesson) => {
            const status = pickFirstString(lesson, ['status', 'state'])?.toLowerCase()
            const lessonRecord = toRecord(lesson)
            const rawFlags = [lessonRecord.isCompleted, lessonRecord.completed, lessonRecord.done]
            const boolByFlag = rawFlags.some((value) => value === true || value === 1 || value === 'true' || value === '1')
            const boolByStatus = status === 'completed' || status === 'done' || status === 'finished'
            return boolByFlag || boolByStatus
          }).length

          const progressFromApi = pickFirstNumber(item, ['progress', 'completion', 'percent', 'percentage'])
          const progressFromLessons = lessons.length > 0
            ? Math.round((doneCount / lessons.length) * 100)
            : 0
          const progress = Math.max(0, Math.min(100, progressFromApi ?? progressFromLessons))

          const title = pickFirstString(item, ['name', 'title', 'className']) ?? `Khóa học ${index + 1}`
          const lastLessonName =
            pickFirstString(lastLesson, ['name', 'title', 'lessonName']) ??
            pickFirstString(item, ['lastLessonName']) ??
            'Chưa có bài học'
          const lastActivity =
            formatRelativeTime(
              pickFirstString(lastLesson, ['updatedAt', 'lastAccessedAt', 'createdAt']) ??
              pickFirstString(item, ['updatedAt', 'lastAccessedAt', 'createdAt']),
            )

          return {
            id: classId,
            title,
            meta: `Bài học cuối: ${lastLessonName} - Học lần cuối: ${lastActivity}`,
            progress,
            image: pickFirstString(item, ['image', 'thumbnail', 'coverImage']) ?? DEFAULT_COURSE_IMAGE,
          }
        })

        setActiveCourses(courses)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName !== 'AbortError') {
          console.warn('Dashboard active courses fetch FAILED:', error)
        }
      }

      const classId =
        pickFirstString(user, ['classId', 'class_id', 'classID']) ??
        readNestedId(user, 'class') ??
        demoIds.classId

      try {
        const cls = await getClass(classId, signal)
        setClassEntity(cls)

        const subjectId =
          pickFirstString(cls, ['subjectId', 'subject_id']) ??
          readNestedId(cls, 'subject') ??
          pickFirstString(user, ['subjectId', 'subject_id']) ??
          demoIds.subjectId

        const subj = await getSubject(subjectId, signal)
        setSubject(subj)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.warn('Dashboard class/subject fetch FAILED:', error)
      }
    }

    fetchDashboardData()

    return () => controller.abort()
  }, [])

  const handleSearch = () => {
    console.log('Search clicked')
  }

  const handleBell = () => {
    setIsNotificationOpen((prev) => !prev)
  }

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

  const handleEditProfile = async () => {
    const id =
      pickFirstString(student, ['id', 'userId', '_id', 'studentId']) ??
      getAuthUserId() ??
      demoIds.studentAId
    const currentName = pickFirstString(student, ['name', 'fullName', 'displayName', 'username']) ?? ''
    const nextName = window.prompt('Nhập tên mới', currentName)?.trim()
    if (!nextName) return
    if (nextName === currentName) return

    const record = student && typeof student === 'object'
      ? (student as Record<string, unknown>)
      : null

    const preferredKeys = ['fullName', 'name', 'displayName', 'username']
    const existingKey = preferredKeys.find((key) => !!record && key in record)
    const patchKey = existingKey ?? 'fullName'
    const patch = { [patchKey]: nextName }

    try {
      await updateUser(id, patch)
      setStudent((prev: unknown) => {
        if (!prev || typeof prev !== 'object') return { id, ...patch }
        return { ...(prev as Record<string, unknown>), ...patch }
      })
      const fresh = await getUser(id)
      setStudent(fresh)
      setStudentError(null)
      console.info('Edit profile success with payload:', patch)
    } catch (error) {
      console.error('Edit profile FAILED:', error)
    }
  }

  const handleContinueCourse = (index: number) => {
    console.log('Continue course clicked', { index, studentId: getAuthUserId() ?? demoIds.studentAId })
  }

  const handleRequiredAction = (index: number) => {
    console.log('Required action clicked', { index, studentId: getAuthUserId() ?? demoIds.studentAId })
  }

  const handleLogout = () => {
    const currentUserId = getAuthUserId() ?? demoIds.studentAId
    console.log('Logout clicked', { studentId: currentUserId })
    clearAuthSession()
    navigate('/login')
  }

  return (
    <div className={styles.container}>
      <Sidebar
        activeItem="dashboard"
        onDashboard={() => navigate('/')}
        onCourses={() => navigate('/classes')}
        onSubjects={() => navigate('/subjects')}
        onSettings={() => navigate('/settings')}
        onLogout={handleLogout}
      />
      <DashboardHeader
        onSearch={handleSearch}
        onBell={handleBell}
        avatarUrl={avatarUrl}
        unreadCount={unreadCount}
        notificationPanel={isNotificationOpen ? (
          <aside className={styles.notificationPopover} ref={notificationPopoverRef}>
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
        ) : null}
      />

      <main className={styles.main}>
        <h1 className={styles.pageTitle}>Bảng điều khiển của tôi</h1>

        <ProfileSummaryCard
          student={student}
          classEntity={classEntity}
          onEdit={handleEditProfile}
          isLoading={isLoadingStudent}
          error={studentError}
        />
        <StatsCard className={styles.hoursCard} title="Tổng số giờ học" value="120 giờ" />
        <StatsCard
          className={styles.completedCard}
          title="Bài học đã hoàn thành"
          value="45"
          valueClassName={styles.completedValue}
          titleClassName={styles.completedLabel}
        />
        <StatsCard
          className={styles.avgCard}
          title="Điểm trung bình"
          value="8.5/10"
          valueClassName={styles.avgValue}
          titleClassName={styles.avgLabel}
        />

        <CourseProgressCard
          classEntity={classEntity}
          subject={subject}
          courses={activeCourses}
          onContinue={handleContinueCourse}
        />
        <NotificationList />
        <RequiredActions onAction={handleRequiredAction} />
      </main>

      <DashboardFooter />
    </div>
  )
}

export default DashboardPage
