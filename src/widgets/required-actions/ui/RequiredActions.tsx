import styles from './RequiredActions.module.css'

export type RequiredActionsProps = {
  onAction?: (index: number) => void
}

export function RequiredActions({ onAction }: RequiredActionsProps) {
  return (
    <aside className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerText}>Hành động yêu cầu</div>
        <div className={styles.headerLine} />
      </div>

      <div className={styles.item1}>
        <div className={styles.itemText1}>Nộp bài tập Giải tích 1.</div>
        <div
          className={styles.button1}
          role="button"
          tabIndex={0}
          onClick={() => onAction?.(0)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onAction?.(0)
          }}
        >
          <div className={styles.buttonText}>Thực hiện ngay</div>
        </div>
        <div className={styles.line1} />
      </div>

      <div className={styles.item2}>
        <div className={styles.itemText2}>Đăng ký môn học tự chọn.</div>
        <div
          className={styles.button2}
          role="button"
          tabIndex={0}
          onClick={() => onAction?.(1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onAction?.(1)
          }}
        >
          <div className={styles.buttonText}>Thực hiện ngay</div>
        </div>
        <div className={styles.line2} />
      </div>

      <div className={styles.item3}>
        <div className={styles.itemText3}>Xem lại tài liệu kiểm tra Lịch sử.</div>
        <div
          className={styles.button3}
          role="button"
          tabIndex={0}
          onClick={() => onAction?.(2)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onAction?.(2)
          }}
        >
          <div className={styles.buttonText}>Thực hiện ngay</div>
        </div>
      </div>
    </aside>
  )
}
