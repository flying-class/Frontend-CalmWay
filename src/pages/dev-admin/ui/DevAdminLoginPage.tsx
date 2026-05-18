import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'

import { writeAuthSession } from '@features/auth/model/storage'

export function DevAdminLoginPage() {
  useEffect(() => {
    if (!import.meta.env.DEV) return

    writeAuthSession({
      accessToken: 'dev-admin-token',
      user: {
        id: 'dev-admin',
        email: 'admin@flyingclass.dev',
        fullName: 'Dev Admin',
        role: 'ADMIN',
      },
    })

    window.location.replace('/admin/kyc')
  }, [])

  if (!import.meta.env.DEV) {
    return <Navigate to="/login" replace />
  }

  return <div>Đang mở cổng admin...</div>
}
