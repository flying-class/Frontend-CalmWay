import { Link, NavLink, Navigate, Outlet } from 'react-router-dom'

import { getHomePathForUser, useAuth } from '@features/auth'
import { pickFirstString } from '@shared/lib/pick'
import { Button } from '@shared/ui/Button'

import styles from './teacher/TeacherPortal.module.css'

const TEACHER_NAV_ITEMS = [
  { to: '/instructor/dashboard/overview', label: 'Tổng quan' },
  { to: '/instructor/dashboard/profile', label: 'Hồ sơ' },
  { to: '/instructor/dashboard/classes', label: 'Lớp học' },
  { to: '/instructor/dashboard/students', label: 'Học viên' },
  { to: '/instructor/dashboard/news', label: 'Bản tin' },
  { to: '/instructor/dashboard/media', label: 'Thư viện ảnh' },
  { to: '/instructor/dashboard/ai', label: 'AI trợ giảng' },
] as const

export function TeacherPortalLayout() {
  const { session, logout } = useAuth()
  const homePath = getHomePathForUser(session?.user)

  if (homePath && !homePath.startsWith('/instructor/dashboard')) {
    return <Navigate to={homePath} replace />
  }

  const teacherName = pickFirstString(session?.user, ['fullName', 'name']) ?? 'Giảng viên'
  const email = pickFirstString(session?.user, ['email']) ?? 'Không có email'

  return (
    <main className={styles.page}>
      <div className={styles.portalShell}>
        <aside className={styles.sidebar}>
          <div>
            <p className={styles.sidebarLabel}>Teacher Portal</p>
            <h1 className={styles.sidebarTitle}>Cổng giảng viên</h1>
            <p className={styles.sidebarDescription}>
              Cấu trúc theo chuẩn enterprise: tách module, điều hướng rõ ràng, dễ mở rộng.
            </p>
          </div>

          <nav className={styles.sidebarNav} aria-label="Điều hướng giảng viên">
            {TEACHER_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`.trim()}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className={styles.sidebarFooter}>
            <div className={styles.metaBox}>
              <div><strong>Giảng viên:</strong> {teacherName}</div>
              <div><strong>Email:</strong> {email}</div>
            </div>
            <div className={styles.inlineActions}>
              <Link to="/">
                <Button variant="secondary">Trang chủ</Button>
              </Link>
              <Button onClick={() => { void logout() }}>Đăng xuất</Button>
            </div>
          </div>
        </aside>

        <section className={styles.contentArea}>
          <Outlet />
        </section>
      </div>
    </main>
  )
}
