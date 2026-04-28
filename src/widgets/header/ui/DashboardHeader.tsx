import styles from './DashboardHeader.module.css'

import { Bell, BookOpen, Search } from 'lucide-react'
import type { ReactNode } from 'react'

export type DashboardHeaderProps = {
  onSearch?: () => void
  onBell?: () => void
  avatarUrl?: string
  unreadCount?: number
  notificationPanel?: ReactNode
}

export function DashboardHeader({ onSearch, onBell, avatarUrl, unreadCount = 0, notificationPanel }: DashboardHeaderProps) {
  return (
    <header className={styles.container}>
      <BookOpen className={styles.bookIcon} />
      <div className={styles.text}>Student Dashboard</div>

      <button
        className={styles.iconButtonSearch}
        type="button"
        aria-label="Tìm kiếm"
        onClick={onSearch}
      >
        <Search className={styles.buttonIcon} />
      </button>
      <div className={styles.bellWrap}>
        <button
          className={styles.iconButtonBell}
          type="button"
          aria-label="Thông báo"
          onClick={onBell}
        >
          <Bell className={styles.buttonIcon} />
          {unreadCount > 0 && (
            <span className={styles.bellBadge}>{unreadCount > 99 ? '99+' : unreadCount}</span>
          )}
        </button>
        {notificationPanel && <div className={styles.notificationSlot}>{notificationPanel}</div>}
      </div>

      <img
        className={styles.image}
        src={avatarUrl ?? '/vite.svg'}
        alt="Avatar"
        loading="lazy"
      />

      <div className={styles.line} />
    </header>
  )
}
