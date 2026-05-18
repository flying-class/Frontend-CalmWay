import styles from './Sidebar.module.css'

import {
  Book,
  ChartNoAxesColumn,
  GraduationCap,
  Home,
  ListTodo,
  LogOut,
  Settings,
} from 'lucide-react'

export type SidebarProps = {
  activeItem?: 'dashboard' | 'courses' | 'subjects' | 'tasks' | 'stats' | 'settings'
  onDashboard?: () => void
  onCourses?: () => void
  onSubjects?: () => void
  onTasks?: () => void
  onStats?: () => void
  onLogout?: () => void
  onSettings?: () => void
}

export function Sidebar({
  activeItem = 'dashboard',
  onDashboard,
  onCourses,
  onSubjects,
  onTasks,
  onStats,
  onLogout,
  onSettings,
}: SidebarProps) {
  const itemClass = (key: SidebarProps['activeItem']) =>
    `${styles.navButton} ${activeItem === key ? styles.navButtonActive : ''}`

  return (
    <aside className={styles.container}>
      <div className={styles.brand}>Bảng điều khiển</div>

      <nav className={styles.nav} aria-label="Menu chính">
        <button className={itemClass('dashboard')} type="button" onClick={onDashboard}>
          <Home className={styles.navIcon} />
          <span>Bảng điều khiển</span>
        </button>

        <button className={itemClass('courses')} type="button" onClick={onCourses}>
          <Book className={styles.navIcon} />
          <span>Lớp học</span>
        </button>

        <button className={itemClass('subjects')} type="button" onClick={onSubjects}>
          <GraduationCap className={styles.navIcon} />
          <span>Môn học</span>
        </button>

        <button className={itemClass('tasks')} type="button" onClick={onTasks}>
          <ListTodo className={styles.navIcon} />
          <span>Bài tập</span>
        </button>

        <button className={itemClass('stats')} type="button" onClick={onStats}>
          <ChartNoAxesColumn className={styles.navIcon} />
          <span>Thống kê</span>
        </button>
      </nav>

      <div className={styles.bottomContainer}>
        <div className={styles.bottomLine} />

        <button
          className={`${styles.bottomButton} ${activeItem === 'settings' ? styles.bottomButtonActive : ''}`}
          type="button"
          aria-label="Cài đặt"
          onClick={onSettings}
        >
          <Settings className={styles.bottomIcon} />
          <span>Cài đặt</span>
        </button>

        <button className={styles.bottomButton} type="button" aria-label="Đăng xuất" onClick={onLogout}>
          <LogOut className={styles.bottomIcon} />
          <span>Đăng xuất</span>
        </button>
      </div>

      <div className={styles.rightLine} />
    </aside>
  )
}
