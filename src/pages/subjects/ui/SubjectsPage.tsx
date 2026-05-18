import styles from './SubjectsPage.module.css'

import {
  Award,
  Atom,
  BadgePercent,
  Bell,
  Binary,
  BookA,
  BookOpen,
  Clock3,
  Cpu,
  FlaskConical,
  Gavel,
  Globe,
  Landmark,
  LayoutGrid,
  Languages,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { listNotifications, listUserNotifications, markNotificationRead, type NotificationEntity } from '@entities/notification'
import { listSubjects } from '@entities/subject'
import { getUser } from '@entities/user'
import { clearAuthSession, getAuthUserId, getAuthUserName } from '@shared/lib/authSession'
import {
  applyNotificationDeepLinkEffects,
  buildNotificationDeepLinkNavigation,
  persistPendingNotificationDeepLink,
} from '@shared/lib/notificationDeepLink'
import { pickFirstNumber, pickFirstString } from '@shared/lib/pick'
import { useNotificationDeepLink } from '@shared/hooks/useNotificationDeepLink'
import { DashboardFooter } from '@widgets/footer/ui/DashboardFooter'
import { Sidebar } from '@widgets/sidebar/ui/Sidebar'

type SubjectCard = {
  id: string
  name: string
  description: string
  lessons: number
  icon: typeof Sparkles
}

type QuickStat = {
  label: string
  value: string
  icon: typeof TrendingUp
  iconBoxClass: string
}

const SUBJECT_ICONS = [
  BadgePercent,
  BookOpen,
  Languages,
  Atom,
  FlaskConical,
  Sparkles,
  Landmark,
  Globe,
  Gavel,
  Binary,
  Cpu,
  BookA,
] as const

const QUICK_STATS: QuickStat[] = [
  { label: 'TIẾN ĐỘ TUẦN NÀY', value: '+24% kiến thức', icon: TrendingUp, iconBoxClass: 'blue' },
  { label: 'THỜI GIAN HỌC', value: '12.5 giờ', icon: Clock3, iconBoxClass: 'orange' },
  { label: 'KHÓA HỌC MỚI', value: '8 khóa vừa thêm', icon: LayoutGrid, iconBoxClass: 'green' },
]

export function SubjectsPage() {
  const navigate = useNavigate()
  useNotificationDeepLink()
  const [subjects, setSubjects] = useState<SubjectCard[]>([])
  const [heroSubjectCount, setHeroSubjectCount] = useState(0)
  const [heroImage, setHeroImage] = useState('/vite.svg')
  const [currentUserName, setCurrentUserName] = useState(getAuthUserName() ?? 'Học sinh')
  const [isLoading, setIsLoading] = useState(true)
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

    const fetchSubjects = async () => {
      try {
        const data = await listSubjects(controller.signal)
        const mapped = data.map((item, index) => {
          const id = pickFirstString(item, ['id', '_id']) ?? `subject-${index}`
          const name = pickFirstString(item, ['name', 'title', 'subjectName']) ?? 'Môn học'
          const description = pickFirstString(item, ['description', 'summary', 'desc']) ?? 'Chưa có mô tả.'
          const lessons = pickFirstNumber(item, ['totalCourses', 'courseCount', 'classCount', 'lessonCount']) ?? 0

          return {
            id,
            name,
            description,
            lessons,
            icon: SUBJECT_ICONS[index % SUBJECT_ICONS.length],
          }
        })

        setSubjects(mapped)
        setHeroSubjectCount(data.length)
        const firstImage =
          pickFirstString(data[0], ['image', 'thumbnail', 'coverImage', 'banner']) ??
          '/vite.svg'
        setHeroImage(firstImage)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('Fetch subjects failed:', error)
        setSubjects([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchSubjects()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const currentUserId = getAuthUserId()
    if (!currentUserId) return () => controller.abort()

    getUser(currentUserId, controller.signal)
      .then((user) => {
        const name = pickFirstString(user, ['fullName', 'name', 'displayName', 'username'])
        if (name) setCurrentUserName(name)
      })
      .catch((error) => {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.warn('Fetch current user for subjects hero failed:', error)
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
          <div className={styles.textPrimary}>Nguyễn Văn A</div>
          <div className={styles.textSecondary}>Học sinh lớp 12</div>

          <div className={`${styles.avatar} ${styles.active}`}>
            <img src="/vite.svg" alt="Avatar" />
            <span className={styles.badge} />
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.tag}>
            <span className={styles.tagItem}>Học tập hiệu quả</span>
          </div>

          <h1 className={styles.heroTitle}>Chào buổi sáng, {currentUserName}! 👋</h1>
          <p className={styles.heroText}>
            Tiếp tục lộ trình học tập của bạn để đạt kết quả tốt nhất trong kỳ thi sắp tới. Bạn có {heroSubjectCount} môn học đang chờ khám phá.
          </p>

          <button type="button" className={styles.primaryButton}>Tiếp tục học ngay</button>
          <button type="button" className={styles.secondaryButton}>Xem lịch học</button>

          <img
            className={styles.heroImage}
            src={heroImage}
            alt="Hoc tap"
          />
        </section>

        <section className={styles.quickStats}>
          {QUICK_STATS.map((item) => {
            const Icon = item.icon
            return (
              <article className={styles.quickStatCard} key={item.label}>
                <div className={`${styles.quickStatIconBox} ${styles[item.iconBoxClass]}`}>
                  <Icon className={styles.quickStatIcon} />
                </div>
                <div className={styles.quickStatLabel}>{item.label}</div>
                <div className={styles.quickStatValue}>{item.value}</div>
              </article>
            )
          })}
        </section>

        <section className={styles.subjectSection}>
          <div className={styles.sectionHead}>
            <h2>Danh sách môn học</h2>
            <p>Lựa chọn môn học bạn muốn khám phá và bắt đầu học tập.</p>
          </div>

          <div className={styles.filters}>
            <button type="button" className={styles.filterActive}>Tất cả</button>
            <button type="button">Tự nhiên</button>
            <button type="button">Xã hội</button>
            <button type="button">Công nghệ</button>
          </div>

          <div className={styles.grid}>
            {(isLoading ? [] : subjects).map((subject) => {
              const Icon = subject.icon
              return (
                <article className={styles.card} key={subject.id} onClick={() => navigate(`/subjects/${subject.id}`)}>
                  <div className={styles.cardIconBox}>
                    <Icon className={styles.cardIcon} />
                  </div>
                  <div className={styles.cardTag}>
                    <span className={styles.cardTagItem}>{subject.lessons} khóa học</span>
                  </div>

                  <h3 className={styles.cardTitle}>{subject.name}</h3>
                  <div className={styles.cardBody}>
                    <p>{subject.description}</p>
                  </div>
                </article>
              )
            })}
            {!isLoading && subjects.length === 0 && (
              <article className={styles.card}>
                <h3 className={styles.cardTitle}>Chưa có môn học</h3>
                <div className={styles.cardBody}>
                  <p>Không tải được danh sách môn học từ API.</p>
                </div>
              </article>
            )}
          </div>
        </section>
      </main>

      <DashboardFooter />
    </div>
  )
}

export default SubjectsPage
