import styles from './DashboardFooter.module.css'

export function DashboardFooter() {
  return (
    <footer className={styles.container}>
      <div className={styles.line} />
      <div className={styles.text}>© 2026 Student Dashboard. All rights reserved.</div>
    </footer>
  )
}
