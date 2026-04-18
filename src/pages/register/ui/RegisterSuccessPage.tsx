import { Link, useSearchParams } from 'react-router-dom'

import styles from './RegisterSuccessPage.module.css'

function normalizeDisplayName(rawName: string | null): string {
  const name = rawName?.trim()
  return name ? name : 'bạn'
}

function normalizeDisplayEmail(rawEmail: string | null): string {
  const email = rawEmail?.trim()
  return email ? email : 'email bạn đã đăng ký'
}

export function RegisterSuccessPage() {
  const [searchParams] = useSearchParams()

  const name = normalizeDisplayName(searchParams.get('name'))
  const email = normalizeDisplayEmail(searchParams.get('email'))

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.badge}>Đăng ký thành công</p>
        <h1 className={styles.title}>Hãy kiểm tra email của bạn</h1>
        <p className={styles.subtitle}>
          Chào {name}, chúng tôi đã gửi email xác thực đến <strong>{email}</strong>. Vui lòng mở hộp thư
          và nhấn vào liên kết xác thực để kích hoạt tài khoản.
        </p>
        <div className={styles.actions}>
          <Link to="/login" className={styles.primary}>Đến trang đăng nhập</Link>
          <Link to="/register" className={styles.secondary}>Đăng ký lại</Link>
        </div>
      </section>
    </main>
  )
}
