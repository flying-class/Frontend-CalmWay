import styles from './NotificationList.module.css'

import { Award } from 'lucide-react'

export function NotificationList() {
  return (
    <aside className={styles.container}>
      <div className={styles.headerContainer}>
        <div className={styles.headerText}>Thông báo</div>
        <div className={styles.line} />
      </div>

      <div className={styles.item1}>
        <Award className={styles.icon} />
        <div className={styles.itemText}>Bài tập mới được giao: Giải tích 1.</div>
        <div className={`${styles.itemLine} ${styles.item1Line}`} />
      </div>
      <div className={styles.item2}>
        <Award className={styles.icon} />
        <div className={styles.itemText}>Kiểm tra sắp tới: Lịch sử Việt Nam.</div>
        <div className={`${styles.itemLine} ${styles.item2Line}`} />
      </div>
      <div className={styles.item3}>
        <Award className={styles.icon} />
        <div className={styles.itemText}>Bạn đã hoàn thành khóa học "Kỹ năng mềm".</div>
      </div>
    </aside>
  )
}
