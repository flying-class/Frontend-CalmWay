import styles from './ClassesPage.module.css'

import { Award, Bell, BookOpen, CalendarDays, Clock3, Link2, Search, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { listClasses } from '@entities/class'
import { listNotifications, listUserNotifications, markNotificationRead, type NotificationEntity } from '@entities/notification'
import { getUser } from '@entities/user'
import { clearAuthSession } from '@shared/lib/authSession'
import { getAuthUserId } from '@shared/lib/authSession'
import {
  applyNotificationDeepLinkEffects,
  buildNotificationDeepLinkNavigation,
  persistPendingNotificationDeepLink,
} from '@shared/lib/notificationDeepLink'
import { pickFirstString } from '@shared/lib/pick'
import { useNotificationDeepLink } from '@shared/hooks/useNotificationDeepLink'
import { DashboardFooter } from '@widgets/footer/ui/DashboardFooter'
import { Sidebar } from '@widgets/sidebar/ui/Sidebar'

type ClassCourse = {
  id: string
  title: string
  teacher: string
  group: string
  purchaseDate: string
  expiryDate: string
  image: string
}

const COURSES: ClassCourse[] = [
  {
    id: 'c1',
    title: '[S3] - LUYỆN ĐỀ THI THỬ TN THPT & ĐH - MÔN VẬT LÍ - CÔ VIDEO CHỮA - CÔ NGUYỄN THỊ LOAN - NĂM 2026',
    teacher: 'Cô Nguyễn Thị Loan',
    group: 'Nhóm: Trao đổi học tập',
    purchaseDate: '16/07/2025',
    expiryDate: '31/07/2026',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=720',
  },
  {
    id: 'c2',
    title: '[S2] - LUYỆN THI TN THPT & ĐH - MÔN VẬT LÍ - THẦY NGUYỄN THẾ VINH - NĂM 2026',
    teacher: 'Thầy Nguyễn Thế Vinh',
    group: 'Nhóm: Đồng hành',
    purchaseDate: '16/07/2025',
    expiryDate: '31/07/2026',
    image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=720',
  },
  {
    id: 'c3',
    title: '[S1] - NỀN TẢNG SGK VẬT LÍ 2 - KẾT NỐI TRI THỨC VỚI CUỘC SỐNG - THẦY NGUYỄN THẾ VINH - NĂM 2026',
    teacher: 'Thầy Nguyễn Thế Vinh',
    group: 'Nhóm: Đồng hành',
    purchaseDate: '18/06/2025',
    expiryDate: '31/07/2026',
    image: 'https://images.unsplash.com/photo-1556157382-97eda2d62296?w=720',
  },
]

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function formatDate(value: string | undefined): string {
  if (!value) return '--/--/----'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

function classHasUser(classItem: unknown, userId: string): boolean {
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
      if (!entry || typeof entry !== 'object') return false
      const asRecord = entry as Record<string, unknown>
      return (
        pickFirstString(asRecord, ['id', '_id', 'userId', 'studentId']) === userId ||
        pickFirstString(asRecord.user, ['id', '_id', 'userId']) === userId
      )
    })
  })
}

export function ClassesPage() {
  const navigate = useNavigate()
  useNotificationDeepLink()
  const [courses, setCourses] = useState<ClassCourse[]>(COURSES)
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

    const fetchData = async () => {
      try {
        const classList = await listClasses(controller.signal)

        let filtered = classList
        if (currentUserId) {
          filtered = classList.filter((item) => classHasUser(item, currentUserId))
          if (filtered.length === 0) filtered = classList
        }

        const mapped: ClassCourse[] = filtered.map((item, index) => ({
          id: pickFirstString(item, ['id', '_id']) ?? `class-${index}`,
          title: pickFirstString(item, ['name', 'title', 'className']) ?? `Lớp học ${index + 1}`,
          teacher:
            pickFirstString(item, ['teacherName', 'instructorName']) ??
            pickFirstString(toRecord(item).teacher, ['name', 'fullName']) ??
            'Giáo viên',
          group: pickFirstString(item, ['groupName', 'supportGroup']) ?? 'Nhóm: Đồng hành',
          purchaseDate: formatDate(pickFirstString(item, ['createdAt', 'purchaseDate', 'boughtAt'])),
          expiryDate: formatDate(pickFirstString(item, ['endDate', 'expiresAt', 'deadline'])),
          image: pickFirstString(item, ['image', 'thumbnail', 'coverImage']) ?? 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=720',
        }))

        if (mapped.length > 0) {
          setCourses(mapped)
        }
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('Fetch classes failed:', error)
      }
    }

    fetchData()

    if (currentUserId) {
      getUser(currentUserId, controller.signal)
        .then((user) => setCurrentUser(user))
        .catch((error) => {
          const errorName = (error as { name?: unknown } | null)?.name
          if (errorName === 'AbortError') return
          console.warn('Fetch current user failed:', error)
        })
    }

    return () => controller.abort()
  }, [])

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

  const supportGroupCount = useMemo(() => {
    return courses.reduce((sum, item) => sum + (item.group ? 1 : 0), 0)
  }, [courses])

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
        <section className={styles.topSection}>
          <p className={styles.kicker}>Khu vực học tập</p>
          <h1>Lớp học của tôi</h1>
          <p className={styles.subtitle}>Quản lý và truy cập nhanh các khóa học bạn đã đăng ký.</p>

          <div className={styles.metrics}>
            <article className={styles.metricCard}>
              <BookOpen size={16} />
              <div>
                <small>KHÓA HỌC</small>
                <strong>{courses.length}</strong>
              </div>
            </article>
            <article className={styles.metricCard}>
              <Users size={16} />
              <div>
                <small>NHÓM HỖ TRỢ</small>
                <strong>{String(supportGroupCount).padStart(2, '0')}</strong>
              </div>
            </article>
          </div>
        </section>

        <div className={styles.tipBox}>
          <strong>Mẹo nhỏ học tập!</strong>
          <span>Tham gia các nhóm Trao đổi học tập trên Facebook để được giải đáp thắc mắc và cập nhật tài liệu mới nhất từ giáo viên.</span>
        </div>

        <section className={styles.listSection}>
          {courses.map((item) => (
            <article className={styles.courseCard} key={item.id}>
              <img src={item.image} alt={item.title} className={styles.cover} />

              <div className={styles.courseContent}>
                <h3>{item.title}</h3>

                <div className={styles.infoRow}>
                  <span className={styles.teacherInfo}><Users size={12} /> Giáo viên: <b>{item.teacher}</b></span>
                  <span className={styles.fbLink}><Link2 size={12} /> Link facebook giáo viên</span>
                </div>

                <div className={styles.infoRow}>
                  <span className={styles.groupInfo}>
                    <Users size={12} /> Group Trao đổi và đồng hành học tập:
                    <em>{item.group}</em>
                  </span>
                  <span className={styles.groupBadge}><Users size={12} /> Nhóm: Đồng hành</span>
                </div>

                <div className={styles.dateRow}>
                  <span className={styles.purchaseDate}><CalendarDays size={12} /> Ngày đặt mua: <b>{item.purchaseDate}</b></span>
                  <span className={styles.expireDate}><Clock3 size={12} /> Ngày hết hạn: <b>{item.expiryDate}</b></span>
                </div>

                <button
                  type="button"
                  className={styles.startBtn}
                  onClick={() => navigate(`/classes/${item.id}`)}
                >
                  Bắt đầu học
                </button>
              </div>
            </article>
          ))}

          <button type="button" className={styles.moreBtn}>Xem thêm khóa học cũ hơn</button>
        </section>
      </main>

      <DashboardFooter />
    </div>
  )
}

export default ClassesPage
