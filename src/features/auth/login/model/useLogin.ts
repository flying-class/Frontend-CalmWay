import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getLecturerKycMe } from '@features/auth/api'
import { getVietnameseErrorMessage } from '@shared/lib/errorMessage'

import { getHomePathForUser, getRoleFromUser, useAuth } from '../../model'
import type { LoginRequestDto } from '../../model'

function getErrorMessage(error: unknown): string {
  return getVietnameseErrorMessage(error, 'Đăng nhập thất bại. Vui lòng thử lại.')
}

export function useLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onLogin = async (input: LoginRequestDto) => {
    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const session = await login(input)
      const role = getRoleFromUser(session.user)

      if (role === 'LECTURER' && session.accessToken) {
        const kycMe = await getLecturerKycMe(session.accessToken)

        if (kycMe.canAccessDashboard || kycMe.status === 'APPROVED') {
          navigate('/instructor/dashboard', { replace: true })
          return
        }

        if (kycMe.isKycPendingReview || kycMe.status === 'PENDING') {
          navigate('/lecturer/kyc-pending', { replace: true })
          return
        }

        navigate('/lecturer/kyc-submit', { replace: true })
        return
      }

      const nextPath = getHomePathForUser(session.user) ?? '/dashboard'
      navigate(nextPath, { replace: true })
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    isSubmitting,
    errorMessage,
    onLogin,
  }
}
