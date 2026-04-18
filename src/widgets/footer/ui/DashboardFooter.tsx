import styles from './DashboardFooter.module.css'

export function DashboardFooter() {
  return (
    <footer className={styles.container}>
      <div className={styles.line} />
      <div className={styles.text}>© 2026 Cổng học viên. Đã đăng ký bản quyền.</div>
    </footer>
  )
}
