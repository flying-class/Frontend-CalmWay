import styles from './SubjectDetailPage.module.css'

import { Award, Bell, BookOpen, ChevronRight, Clock3, Lock, Search, SlidersHorizontal, Star } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { listClasses } from '@entities/class'
import { listLessons } from '@entities/lesson'
import { listNotifications, listUserNotifications, markNotificationRead, type NotificationEntity } from '@entities/notification'
import { getSubject } from '@entities/subject'
import { getUser } from '@entities/user'
import { clearAuthSession } from '@shared/lib/authSession'
import { getAuthUserId } from '@shared/lib/authSession'
import {
  applyNotificationDeepLinkEffects,
  buildNotificationDeepLinkNavigation,
  persistPendingNotificationDeepLink,
} from '@shared/lib/notificationDeepLink'
import { pickFirstNumber, pickFirstString } from '@shared/lib/pick'
import { useNotificationDeepLink } from '@shared/hooks/useNotificationDeepLink'
import { DashboardFooter } from '@widgets/footer/ui/DashboardFooter'
import { Sidebar } from '@widgets/sidebar/ui/Sidebar'

type SubjectMeta = {
  id: string
  title: string
  description: string
  courses: number
  lectures: number
  students: number
}

type CourseItem = {
  id: string
  title: string
  teacher: string
  price: string
  isFree?: boolean
  cta: string
  image: string
  chapters: number
  lessons: number
  tests: number
  deadline: string
  rating: string
  students: string
}

const DEFAULT_SUBJECT: SubjectMeta = {
  id: 'unknown',
  title: 'Môn học',
  description: 'Tổng hợp các khóa học theo môn.',
  courses: 0,
  lectures: 0,
  students: 0,
}

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1513258496099-48168024aec0?w=640'

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function formatDate(value: string | undefined): string {
  if (!value) return 'Vô thời hạn'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

function readClassSubjectId(classItem: unknown): string | undefined {
  const direct = pickFirstString(classItem, ['subjectId', 'subject_id'])
  if (direct) return direct
  const record = toRecord(classItem)
  return pickFirstString(record.subject, ['id', '_id'])
}

function readLessonClassId(lesson: unknown): string | undefined {
  const direct = pickFirstString(lesson, ['classId', 'class_id'])
  if (direct) return direct
  const record = toRecord(lesson)
  return pickFirstString(record.class, ['id', '_id'])
}

export function SubjectDetailPage() {
  const navigate = useNavigate()
  useNotificationDeepLink()
  const { subjectId = '' } = useParams()

  const [subject, setSubject] = useState<SubjectMeta>(DEFAULT_SUBJECT)
  const [courses, setCourses] = useState<CourseItem[]>([])
  const [currentUser, setCurrentUser] = useState<unknown>(null)
  const [notifications, setNotifications] = useState<NotificationEntity[]>([])
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [notificationTab, setNotificationTab] = useState<'all' | 'unread'>('all')
  const notificationPopoverRef = useRef<HTMLDivElement | null>(null)

  const unreadCount = useMemo(() => notifications.filter((item) => !item.isRead).length, [notifications])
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

    const fetchData = async () => {
      try {
        const [subjectData, classData, lessonData] = await Promise.all([
          subjectId ? getSubject(subjectId, controller.signal) : Promise.resolve(null),
          listClasses(controller.signal),
          listLessons(controller.signal),
        ])

        const subjectIdValue = pickFirstString(subjectData, ['id', '_id']) ?? subjectId ?? 'unknown'
        const subjectTitle = pickFirstString(subjectData, ['name', 'title', 'subjectName']) ?? 'Môn học'
        const subjectDescription = pickFirstString(subjectData, ['description', 'summary', 'desc']) ?? 'Tổng hợp các khóa học theo môn.'

        const classesOfSubject = classData.filter((item) => readClassSubjectId(item) === subjectIdValue)
        const classIds = new Set(classesOfSubject.map((item) => pickFirstString(item, ['id', '_id'])).filter(Boolean) as string[])

        const lessonsOfSubject = lessonData.filter((item) => {
          const clsId = readLessonClassId(item)
          return !!clsId && classIds.has(clsId)
        })

        const lessonsByClass = new Map<string, unknown[]>()
        for (const lesson of lessonsOfSubject) {
          const clsId = readLessonClassId(lesson)
          if (!clsId) continue
          const list = lessonsByClass.get(clsId) ?? []
          list.push(lesson)
          lessonsByClass.set(clsId, list)
        }

        const mappedCourses: CourseItem[] = classesOfSubject.map((cls, index) => {
          const classId = pickFirstString(cls, ['id', '_id']) ?? `class-${index}`
          const lessonCount = lessonsByClass.get(classId)?.length ?? 0
          const title = pickFirstString(cls, ['name', 'title', 'className']) ?? `Khóa học ${index + 1}`
          const teacher =
            pickFirstString(cls, ['teacherName', 'instructorName', 'teacher']) ??
            pickFirstString(toRecord(cls).teacher, ['name', 'fullName']) ??
            'Giáo viên'

          const rawPrice = pickFirstNumber(cls, ['price', 'fee', 'tuition']) ?? 0
          const isFree = rawPrice <= 0
          const price = isFree ? 'Miễn phí' : `${rawPrice.toLocaleString('vi-VN')} đ`

          const studentCount = pickFirstNumber(cls, ['studentCount', 'enrolledCount']) ?? 0
          const rating = pickFirstNumber(cls, ['rating', 'avgRating']) ?? 4.8

          return {
            id: classId,
            title,
            teacher,
            price,
            isFree,
            cta: isFree ? 'Tiếp tục học thử' : 'Đặt mua ngay',
            image: pickFirstString(cls, ['image', 'thumbnail', 'coverImage']) ?? DEFAULT_IMAGE,
            chapters: pickFirstNumber(cls, ['chapterCount', 'moduleCount']) ?? Math.max(1, Math.round(lessonCount / 3)),
            lessons: pickFirstNumber(cls, ['lessonCount']) ?? lessonCount,
            tests: pickFirstNumber(cls, ['testCount', 'examCount']) ?? Math.max(0, Math.round(lessonCount / 4)),
            deadline: formatDate(pickFirstString(cls, ['endDate', 'expiresAt', 'deadline'])),
            rating: String(rating),
            students: `${studentCount} học viên`,
          }
        })

        const totalCourses = pickFirstNumber(subjectData, ['totalCourses', 'courseCount', 'classCount']) ?? mappedCourses.length

        setSubject({
          id: subjectIdValue,
          title: subjectTitle,
          description: subjectDescription,
          courses: totalCourses,
          lectures: mappedCourses.reduce((sum, item) => sum + item.lessons, 0),
          students: mappedCourses.reduce((sum, item) => {
            const value = Number(item.students.split(' ')[0])
            return sum + (Number.isFinite(value) ? value : 0)
          }, 0),
        })

        setCourses(mappedCourses)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('Fetch subject detail failed:', error)
        setSubject(DEFAULT_SUBJECT)
        setCourses([])
      }
    }

    fetchData()
    return () => controller.abort()
  }, [subjectId])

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

  const profileName = useMemo(
    () => pickFirstString(currentUser, ['fullName', 'name', 'displayName']) ?? 'Nguyễn Văn A',
    [currentUser],
  )

  const profileClass = useMemo(
    () => pickFirstString(currentUser, ['className', 'gradeLabel']) ?? 'Học sinh lớp 12',
    [currentUser],
  )

  return (
    <div className={styles.page}>
      <Sidebar
        activeItem="subjects"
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
          <button type="button" className={styles.bellButton} aria-label="Thông báo" onClick={handleBell}>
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
        <section className={styles.headerPanel}>
          <div className={styles.breadcrumb}>
            Danh sách môn học <ChevronRight size={16} /> <span>{subject.title}</span>
          </div>

          <div className={styles.subjectIcon}><BookOpen size={30} /></div>
          <h1>{subject.title}</h1>
          <p>{subject.description}</p>

          <div className={styles.statsBox}>
            <div className={styles.statItem}>
              <div className={styles.statValue}>{subject.courses}</div>
              <div className={styles.statLabel}>KHÓA HỌC</div>
            </div>
            <div className={styles.statLine} />
            <div className={styles.statItem}>
              <div className={styles.statValue}>{subject.lectures}+</div>
              <div className={styles.statLabel}>BÀI GIẢNG</div>
            </div>
            <div className={styles.statLine} />
            <div className={styles.statItem}>
              <div className={styles.statValue}>{subject.students}+</div>
              <div className={styles.statLabel}>HỌC SINH</div>
            </div>
          </div>
        </section>

        <section className={styles.toolbar}>
          <div className={styles.sorts}>
            <span className={styles.sortLabel}>Sắp xếp theo:</span>
            <button className={styles.activeSort} type="button">Mới nhất</button>
            <button className={styles.sortButton} type="button">Phổ biến nhất</button>
            <button className={styles.sortButton} type="button">Giá thấp đến cao</button>
          </div>
          <div className={styles.rightTools}>
            <button type="button" className={styles.filterButton}>
              <SlidersHorizontal className={styles.filterIcon} />
              <span>Lọc khóa học</span>
            </button>
            <div className={styles.toolsDivider} />
            <span className={styles.countText}>Hiển thị {Math.min(5, courses.length)} / {courses.length} khóa học</span>
          </div>
        </section>

        <section className={styles.courseList}>
          {courses.map((course) => (
            <article className={styles.courseCard} key={course.id}>
              <div className={styles.imageWrap}>
                <img src={course.image} alt={course.title} className={styles.cover} />
                <div className={styles.imageOverlay}>
                  <div className={`${styles.teacherAvatar} ${styles.active}`}>
                    <img src="/vite.svg" alt={course.teacher} />
                    <span className={styles.teacherBadge} />
                  </div>
                  <div className={styles.teacherName}>{course.teacher}</div>
                </div>
              </div>

              <div className={styles.courseContent}>
                <h3>{course.title}</h3>
                <div className={styles.metaTop}>
                  <span className={styles.metaTopItem}>Chuyên đề: {course.chapters}</span>
                  <span className={styles.metaTopItem}>Bài giảng: {course.lessons}</span>
                  <span className={styles.metaTopExam}>Đề thi: {course.tests}</span>
                </div>

                <div className={styles.metaBottom}>
                  <div className={styles.metaBottomLine} />

                  <Clock3 className={styles.deadlineIcon} />
                  <span className={styles.deadlineText}>Hạn học: {course.deadline}</span>

                  <Star className={styles.starIcon} />
                  <span className={styles.ratingText}>{course.rating}</span>
                  <span className={styles.studentsText}>{course.students}</span>
                </div>

                <div className={styles.bottomRow}>
                  <div className={styles.priceWrap}>
                    <small>GIÁ KHÓA HỌC</small>
                    <strong className={course.isFree ? styles.freePrice : ''}>{course.price}</strong>
                  </div>
                  <button className={styles.freeTag} type="button">
                    <Lock size={12} /> Học thử miễn phí
                  </button>
                  <button className={course.isFree ? styles.tryButton : styles.buyButton} type="button">
                    {course.cta}
                  </button>
                </div>
              </div>
            </article>
          ))}
          {courses.length === 0 && (
            <p>Chưa có khóa học cho môn này.</p>
          )}
        </section>
      </main>

      <DashboardFooter />
    </div>
  )
}

export default SubjectDetailPage
