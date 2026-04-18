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
  onLogout?: () => void
  onSettings?: () => void
}

export function Sidebar({ onLogout, onSettings }: SidebarProps) {
  return (
    <aside className={styles.container}>
      <div className={styles.brand}>Bảng điều khiển học viên</div>

      <div className={styles.activeItem}>
        <Home className={styles.houseIcon} />
        <div className={styles.activeText}>Tổng quan</div>
      </div>

      <Book className={styles.bookIcon} />
      <div className={styles.coursesText}>Khóa học</div>

      <GraduationCap className={styles.gradIcon} />
      <div className={styles.gradesText}>Điểm số</div>

      <ListTodo className={styles.todoIcon} />
      <div className={styles.todoText}>Việc cần làm</div>

      <ChartNoAxesColumn className={styles.statsIcon} />
      <div className={styles.statsText}>Thống kê</div>

      <div className={styles.bottomContainer}>
        <div className={styles.bottomLine} />

        <button className={styles.settingsButton} type="button" aria-label="Cài đặt" onClick={onSettings} />
        <Settings className={styles.settingsIcon} />
        <div className={styles.settingsText}>Cài đặt</div>

        <button className={styles.logoutButton} type="button" aria-label="Đăng xuất" onClick={onLogout} />
        <LogOut className={styles.logoutIcon} />
        <div className={styles.logoutText}>Đăng xuất</div>
      </div>

      <div className={styles.rightLine} />
    </aside>
  )
}
