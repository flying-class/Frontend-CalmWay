import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

import { getHomePathForUser } from './role'
import { useAuth } from './useAuth'

type RequireGuestProps = {
  children: ReactNode
}

export function RequireGuest({ children }: RequireGuestProps) {
  const { session, isHydrating } = useAuth()

  if (isHydrating) {
    return <div>Đang tải phiên đăng nhập...</div>
  }

  if (session?.accessToken) {
    const targetPath = getHomePathForUser(session.user) ?? '/dashboard'
    return <Navigate to={targetPath} replace />
  }

  return <>{children}</>
}
