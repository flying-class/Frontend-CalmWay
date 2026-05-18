import { useState } from 'react'

import { HttpError } from '@shared/api'

import { loginRequest, registerRequest } from '../../api/authApi'
import { writeAuthSession } from '../../model/storage'

type LoginPayload = {
  email: string
  password: string
}

type RegisterPayload = {
  email: string
  password: string
  fullName: string
}

function readErrorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    const body = error.body as Record<string, unknown> | undefined
    const fromBody = body?.message
    if (Array.isArray(fromBody)) return fromBody.join(', ')
    if (typeof fromBody === 'string') return fromBody
    return `Yeu cau that bai (${error.status})`
  }

  if (error instanceof Error) return error.message
  return 'Da xay ra loi khong xac dinh'
}

export function useLogin() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const clearFeedback = () => {
    setErrorMessage(null)
    setSuccessMessage(null)
  }

  const submitLogin = async (payload: LoginPayload): Promise<boolean> => {
    setIsSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      const session = await loginRequest(payload)
      writeAuthSession(session)
      setSuccessMessage('Dang nhap thanh cong')
      return true
    } catch (error) {
      setErrorMessage(readErrorMessage(error))
      return false
    } finally {
      setIsSubmitting(false)
    }
  }

  const submitRegister = async (payload: RegisterPayload): Promise<boolean> => {
    setIsSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      await registerRequest({
        email: payload.email,
        password: payload.password,
        fullName: payload.fullName,
        role: 'STUDENT',
      })
      setSuccessMessage('Dang ky thanh cong, vui long dang nhap')
      return true
    } catch (error) {
      setErrorMessage(readErrorMessage(error))
      return false
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    isSubmitting,
    errorMessage,
    successMessage,
    clearFeedback,
    submitLogin,
    submitRegister,
  }
}
