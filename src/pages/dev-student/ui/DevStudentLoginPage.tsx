import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'

import { writeAuthSession } from '@features/auth/model/storage'

export function DevStudentLoginPage() {
  useEffect(() => {
    if (!import.meta.env.DEV) return

    writeAuthSession({
      accessToken: 'dev-student-token',
      user: {
        id: 'dev-student',
        email: 'student@flyingclass.dev',
        fullName: 'Dev Student',
        role: 'STUDENT',
      },
    })

    window.location.replace('/dashboard')
  }, [])

  if (!import.meta.env.DEV) {
    return <Navigate to="/login" replace />
  }

  return <div>Dang mo cong student...</div>
}
