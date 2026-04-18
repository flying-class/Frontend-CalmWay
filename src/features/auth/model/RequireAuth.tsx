import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { getHomePathByRole, getHomePathForUser, getRoleFromUser } from './role'
import type { UserRole } from './types'
import { useAuth } from './useAuth'

type RequireAuthProps = {
  children: ReactNode
  allowedRoles?: UserRole[]
}

export function RequireAuth({ children, allowedRoles }: RequireAuthProps) {
  const location = useLocation()
  const { session, isHydrating } = useAuth()

  if (isHydrating) {
    return <div>Đang tải phiên đăng nhập...</div>
  }

  if (!session?.accessToken) {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/login" replace state={{ from }} />
  }

  if (allowedRoles?.length) {
    const role = getRoleFromUser(session.user)
    if (!role) {
      return <Navigate to="/dashboard" replace />
    }

    if (!allowedRoles.includes(role)) {
      const targetPath = getHomePathForUser(session.user) ?? getHomePathByRole(role)
      return <Navigate to={targetPath} replace />
    }

    if (role === 'LECTURER' && location.pathname === '/instructor/dashboard') {
      const targetPath = getHomePathForUser(session.user) ?? '/lecturer/kyc-submit'
      if (targetPath !== '/instructor/dashboard') {
        return <Navigate to={targetPath} replace />
      }
    }
  }

  return <>{children}</>
}
