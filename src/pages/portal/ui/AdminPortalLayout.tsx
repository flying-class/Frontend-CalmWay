import { Bell, BookCheck, CircleUserRound, CreditCard, GraduationCap, LayoutDashboard, LibraryBig, LogOut, Search, Settings, ShieldCheck, Users } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '@features/auth'
import { pickFirstString } from '@shared/lib/pick'

import styles from './AdminDashboardPage.module.css'

const ADMIN_NAV_ITEMS = [
  { to: '/admin/overview', label: 'Bảng điều khiển', icon: LayoutDashboard },
  { to: '/admin/kyc', label: 'Quản lý giáo viên', icon: ShieldCheck },
  { to: '/admin/users', label: 'Quản lý người dùng', icon: Users },
  { to: '/admin/classes', label: 'Quản lý lớp học', icon: LibraryBig },
  { to: '/admin/courses', label: 'Kiểm duyệt nội dung', icon: BookCheck },
  { to: '/admin/finance', label: 'Tài chính', icon: CreditCard },
  { to: '/admin/settings', label: 'Cài đặt hệ thống', icon: Settings },
] as const

const PAGE_TITLE_MAP: Record<string, string> = {
  '/admin/overview': 'Tổng quan dashboard',
  '/admin/kyc': 'Quản lý giáo viên',
  '/admin/users': 'Quản lý người dùng',
  '/admin/finance': 'Tài chính',
  '/admin/settings': 'Cài đặt hệ thống',
  '/admin/classes': 'Quản lý lớp học',
  '/admin/courses': 'Nhật ký kiểm duyệt AI',
}

export function AdminPortalLayout() {
  const { session, logout } = useAuth()
  const location = useLocation()
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  const adminName = pickFirstString(session?.user, ['fullName', 'name']) ?? 'Quản trị viên'
  const pageTitle = PAGE_TITLE_MAP[location.pathname] ?? 'Cổng quản trị'
  const adminInitial = adminName.charAt(0).toUpperCase()

  return (
    <main className={`${styles.page} ${theme === 'light' ? styles.pageLight : ''}`.trim()}>
      <header className={styles.topbar}>
        <div className={styles.topbarTitle}>Cổng Quản Trị E-Learning</div>
        <div className={styles.topbarRight}>
          <label className={styles.searchInputWrap}>
            <Search size={16} />
            <input className={styles.searchInput} placeholder="Tìm kiếm..." aria-label="Tìm kiếm" />
          </label>
          <button type="button" className={styles.topIconButton} aria-label="Thông báo">
            <Bell size={16} />
          </button>
          <button
            type="button"
            className={styles.themeToggle}
            onClick={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}
          </button>
          <div className={styles.adminAvatar}>
            <CircleUserRound size={16} />
            <span>{adminInitial}</span>
          </div>
        </div>
      </header>

      <div className={styles.shell}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarBrand}>
            <span className={styles.sidebarBrandIcon}>
              <GraduationCap size={14} />
            </span>
            Cổng Quản Trị E-Learning
          </div>

          <nav className={styles.adminNav}>
            {ADMIN_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `${styles.adminNavLink} ${isActive ? styles.adminNavLinkActive : ''}`.trim()}
              >
                <item.icon size={17} />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button type="button" className={styles.logoutButton} onClick={() => { void logout() }}>
            <LogOut size={16} />
            Đăng xuất
          </button>
        </aside>

        <section className={styles.contentWrap}>
          <h1 className={styles.title}>{pageTitle}</h1>
          <Outlet />
        </section>
      </div>

      <footer className={styles.footerBar}>© 2026 Cổng Quản Trị E-Learning. Bảo lưu mọi quyền.</footer>
    </main>
  )
}







