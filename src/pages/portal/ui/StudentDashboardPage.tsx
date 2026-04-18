import { Link } from 'react-router-dom'

import { useAuth } from '@features/auth'
import { Button } from '@shared/ui/Button'
import { pickFirstString } from '@shared/lib/pick'

import styles from './PortalPage.module.css'

export function StudentDashboardPage() {
  const { session, logout } = useAuth()
  const userName = pickFirstString(session?.user, ['fullName', 'name']) ?? 'Học viên'
  const email = pickFirstString(session?.user, ['email']) ?? 'Không có'

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>Cổng Học Viên</h1>
        <p className={styles.description}>Đăng nhập thành công. Bạn đang ở trang tổng quan học viên.</p>

        <div className={styles.metaBox}>
          <div>
            <strong>Họ tên:</strong> {userName}
          </div>
          <div>
            <strong>Email:</strong> {email}
          </div>
          <div>
            <strong>Vai trò:</strong> HỌC VIÊN
          </div>
        </div>

        <div className={styles.actions}>
          <Link to="/">
            <Button variant="secondary">Về Trang Chủ</Button>
          </Link>
          <Button onClick={() => { void logout() }}>Đăng xuất</Button>
        </div>
      </section>
    </main>
  )
}
