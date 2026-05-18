import styles from './SettingsPage.module.css'

import { Bell, Mail, MessageSquare, Search, Shield, SlidersHorizontal, Eye, Lock, Wallet, CreditCard, Sun, Moon, Check } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { listNotifications, listUserNotifications, type NotificationEntity } from '@entities/notification'
import { getUser } from '@entities/user'
import { clearAuthSession, getAuthUserId } from '@shared/lib/authSession'
import { pickFirstString } from '@shared/lib/pick'
import { DashboardFooter } from '@widgets/footer/ui/DashboardFooter'
import { Sidebar } from '@widgets/sidebar/ui/Sidebar'

type ToggleSetting = {
  id: string
  label: string
  description: string
  enabled: boolean
  icon: 'mail' | 'book' | 'teacher' | 'eye' | 'lock'
}

type AppTheme = 'light' | 'dark'

const APP_THEME_KEY = 'appTheme'

const DEFAULT_NOTIFICATIONS: ToggleSetting[] = [
  {
    id: 'email',
    label: 'Email thông báo',
    description: 'Nhận thông tin cập nhật về hệ thống qua địa chỉ email cá nhân.',
    enabled: true,
    icon: 'mail',
  },
  {
    id: 'study',
    label: 'Thông báo học tập',
    description: 'Cập nhật lịch học, bài tập mới và các tài liệu vừa được tải lên.',
    enabled: true,
    icon: 'book',
  },
  {
    id: 'teacher',
    label: 'Tin nhắn từ giáo viên',
    description: 'Thông báo đẩy khi có tin nhắn trực tiếp từ giáo viên bộ môn.',
    enabled: false,
    icon: 'teacher',
  },
]

const DEFAULT_PRIVACY: ToggleSetting[] = [
  {
    id: 'showProfile',
    label: 'Hiển thị thông tin cá nhân',
    description: 'Cho phép bạn học trong trường tìm thấy và xem hồ sơ cơ bản của bạn.',
    enabled: true,
    icon: 'eye',
  },
  {
    id: 'showScore',
    label: 'Công khai kết quả học tập',
    description: 'Hiển thị xếp hạng và điểm số của bạn trên bảng tin của lớp.',
    enabled: false,
    icon: 'lock',
  },
]

function iconFor(type: ToggleSetting['icon']) {
  if (type === 'mail') return <Mail size={16} />
  if (type === 'book') return <SlidersHorizontal size={16} />
  if (type === 'teacher') return <MessageSquare size={16} />
  if (type === 'eye') return <Eye size={16} />
  return <Lock size={16} />
}

export function SettingsPage() {
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState<unknown>(null)
  const [notifications, setNotifications] = useState<NotificationEntity[]>([])
  const [notificationSettings, setNotificationSettings] = useState<ToggleSetting[]>(DEFAULT_NOTIFICATIONS)
  const [privacySettings, setPrivacySettings] = useState<ToggleSetting[]>(DEFAULT_PRIVACY)
  const [appTheme, setAppTheme] = useState<AppTheme>(() => {
    const stored = window.localStorage.getItem(APP_THEME_KEY)
    if (stored === 'dark' || stored === 'light') return stored
    return 'light'
  })

  const unreadCount = useMemo(() => notifications.filter((item) => !item.isRead).length, [notifications])
  const profileName = useMemo(
    () => pickFirstString(currentUser, ['fullName', 'name', 'displayName']) ?? 'Nguyễn Văn A',
    [currentUser],
  )
  const profileClass = useMemo(
    () => pickFirstString(currentUser, ['className', 'gradeLabel']) ?? 'Lớp 12A1',
    [currentUser],
  )

  useEffect(() => {
    const controller = new AbortController()
    const userId = getAuthUserId()

    if (userId) {
      getUser(userId, controller.signal)
        .then((data) => setCurrentUser(data))
        .catch((error) => {
          const errorName = (error as { name?: unknown } | null)?.name
          if (errorName === 'AbortError') return
          console.warn('Fetch settings user failed:', error)
        })
    }

    const fetchNotifications = async () => {
      try {
        const data = userId
          ? await listUserNotifications(userId, controller.signal)
          : await listNotifications(controller.signal)
        setNotifications(data)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.warn('Fetch settings notifications failed:', error)
      }
    }

    fetchNotifications()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appTheme)
    window.localStorage.setItem(APP_THEME_KEY, appTheme)
  }, [appTheme])

  const toggleNotificationSetting = (id: string) => {
    setNotificationSettings((prev) => prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)))
  }

  const togglePrivacySetting = (id: string) => {
    setPrivacySettings((prev) => prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)))
  }

  const handleThemeChange = (theme: AppTheme) => {
    setAppTheme(theme)
  }

  return (
    <div className={styles.page}>
      <Sidebar
        activeItem="settings"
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
          <input type="text" placeholder="Tìm kiếm cài đặt..." />
        </label>

        <button type="button" className={styles.bellButton} aria-label="Thông báo" onClick={() => navigate('/')}>
          <Bell className={styles.icon} />
          {unreadCount > 0 && <span className={styles.bellBadge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </button>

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
        <section className={styles.intro}>
          <h1>Cài đặt</h1>
          <p>Quản lý trải nghiệm cá nhân, thông báo và bảo mật tài khoản của bạn.</p>
        </section>

        <section className={styles.contentGrid}>
          <article className={styles.profileCard}>
            <div className={styles.userCardTop}>
              <img src="/vite.svg" alt={profileName} />
              <h3>{profileName}</h3>
              <p>{profileClass} • Mã HS: 2024HS001</p>
            </div>
            <button type="button" className={styles.secondaryBtn}>Chỉnh sửa hồ sơ</button>
          </article>

          <article className={styles.themeCard}>
            <div className={styles.cardHeader}><SlidersHorizontal size={16} /> Giao diện ứng dụng</div>
            <div className={styles.themeOptions}>
              <button
                type="button"
                className={`${styles.themeLight} ${appTheme === 'light' ? styles.themeOptionActive : ''}`}
                aria-label="Chọn giao diện sáng"
                onClick={() => handleThemeChange('light')}
              >
                <div className={styles.themePreviewLineLong} />
                <div className={styles.themePreviewLineShort} />
                <div className={styles.themePreviewLineMid} />
                <div className={styles.themePreviewSquare} />
                {appTheme === 'light' && (
                  <div className={styles.themeSelected}>
                    <Check className={styles.themeSelectedIcon} />
                  </div>
                )}
              </button>
              <button
                type="button"
                className={`${styles.themeDark} ${appTheme === 'dark' ? styles.themeOptionActive : ''}`}
                aria-label="Chọn giao diện tối"
                onClick={() => handleThemeChange('dark')}
              >
                <div className={styles.themeDarkLineLong} />
                <div className={styles.themeDarkLineShort} />
                <div className={styles.themeDarkLineMid} />
                <div className={styles.themeDarkSquare} />
                {appTheme === 'dark' && (
                  <div className={styles.themeSelected}>
                    <Check className={styles.themeSelectedIcon} />
                  </div>
                )}
              </button>
            </div>
            <div className={styles.themeLabels}>
              <div className={`${styles.themeLabel} ${appTheme === 'light' ? styles.themeLabelActive : ''}`}><Sun size={16} /> Giao diện Sáng</div>
              <div className={`${styles.themeLabel} ${appTheme === 'dark' ? styles.themeLabelActive : ''}`}><Moon size={16} /> Giao diện Tối</div>
            </div>
          </article>

          <article className={styles.walletCard}>
            <div className={styles.walletDecoration} aria-hidden="true">
              <Wallet className={styles.walletBgIcon} />
            </div>
            <span className={styles.badgeNew}>Tính năng mới</span>
            <h4>Số dư Student Hub</h4>
            <p>Nạp tiền để thanh toán học phí, mua tài liệu và các dịch vụ khác.</p>
            <div className={styles.money}>500.000 <small>VND</small></div>
            <button type="button" className={styles.primaryBtn}>
              <CreditCard className={styles.primaryBtnIcon} />
              <span>Nạp tiền ngay</span>
            </button>
          </article>

          <article className={styles.settingsCard}>
            <div className={styles.cardHeader}><Bell size={16} /> Thông báo</div>
            <div className={styles.settingList}>
              {notificationSettings.map((item) => (
                <div className={styles.settingRow} key={item.id}>
                  <div className={styles.settingIcon}>{iconFor(item.icon)}</div>
                  <div className={styles.settingInfo}>
                    <strong>{item.label}</strong>
                    <span>{item.description}</span>
                  </div>
                  <button
                    type="button"
                    className={`${styles.switch} ${item.enabled ? styles.switchOn : ''}`}
                    onClick={() => toggleNotificationSetting(item.id)}
                    aria-label={`Chuyển trạng thái ${item.label}`}
                  >
                    <span className={styles.switchThumb} />
                  </button>
                </div>
              ))}
            </div>
          </article>

          <article className={styles.settingsCardWide}>
            <div className={styles.cardHeader}><Shield size={16} /> Quyền riêng tư</div>
            <div className={styles.settingList}>
              {privacySettings.map((item) => (
                <div className={styles.settingRow} key={item.id}>
                  <div className={styles.settingIcon}>{iconFor(item.icon)}</div>
                  <div className={styles.settingInfo}>
                    <strong>{item.label}</strong>
                    <span>{item.description}</span>
                  </div>
                  <button
                    type="button"
                    className={`${styles.switch} ${item.enabled ? styles.switchOn : ''}`}
                    onClick={() => togglePrivacySetting(item.id)}
                    aria-label={`Chuyển trạng thái ${item.label}`}
                  >
                    <span className={styles.switchThumb} />
                  </button>
                </div>
              ))}
            </div>
          </article>
        </section>

        <div className={styles.actions}>
          <button type="button" className={styles.resetBtn}>Khôi phục mặc định</button>
          <button type="button" className={styles.saveBtn}>Lưu thay đổi</button>
        </div>
      </main>

      <DashboardFooter />
    </div>
  )
}

export default SettingsPage
