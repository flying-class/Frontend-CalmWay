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
      <div className={styles.brand}>Student Dashboard</div>

      <div className={styles.activeItem}>
        <Home className={styles.houseIcon} />
        <div className={styles.activeText}>Dashboard</div>
      </div>

      <Book className={styles.bookIcon} />
      <div className={styles.coursesText}>Courses</div>

      <GraduationCap className={styles.gradIcon} />
      <div className={styles.gradesText}>Grades</div>

      <ListTodo className={styles.todoIcon} />
      <div className={styles.todoText}>To-Do List</div>

      <ChartNoAxesColumn className={styles.statsIcon} />
      <div className={styles.statsText}>Stats</div>

      <div className={styles.bottomContainer}>
        <div className={styles.bottomLine} />

        <button className={styles.settingsButton} type="button" aria-label="Settings" onClick={onSettings} />
        <Settings className={styles.settingsIcon} />
        <div className={styles.settingsText}>Settings</div>

        <button className={styles.logoutButton} type="button" aria-label="Log Out" onClick={onLogout} />
        <LogOut className={styles.logoutIcon} />
        <div className={styles.logoutText}>Log Out</div>
      </div>

      <div className={styles.rightLine} />
    </aside>
  )
}
