import styles from './DashboardHeader.module.css'

import { Bell, BookOpen, Search } from 'lucide-react'

export type DashboardHeaderProps = {
  onSearch?: () => void
  onBell?: () => void
  avatarUrl?: string
}

export function DashboardHeader({ onSearch, onBell, avatarUrl }: DashboardHeaderProps) {
  return (
    <header className={styles.container}>
      <BookOpen className={styles.bookIcon} />
      <div className={styles.text}>Bảng điều khiển học viên</div>

      <button
        className={styles.iconButtonSearch}
        type="button"
        aria-label="Tìm kiếm"
        onClick={onSearch}
      >
        <Search className={styles.buttonIcon} />
      </button>
      <button
        className={styles.iconButtonBell}
        type="button"
        aria-label="Thông báo"
        onClick={onBell}
      >
        <Bell className={styles.buttonIcon} />
      </button>

      <img
        className={styles.image}
        src={avatarUrl ?? '/vite.svg'}
        alt="Ảnh đại diện"
        loading="lazy"
      />

      <div className={styles.line} />
    </header>
  )
}
