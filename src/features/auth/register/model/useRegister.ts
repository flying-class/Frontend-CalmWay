import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getVietnameseErrorMessage } from '@shared/lib/errorMessage'

import { useAuth } from '../../model'
import type { RegisterRequestDto } from '../../model'

function normalizeRegisterInput(input: RegisterRequestDto): RegisterRequestDto {
  const email = input.email.trim().toLowerCase()
  const fullName = input.fullName.trim().replace(/\s+/g, ' ')
  const password = input.password
  const role = input.role

  if (!email) {
    throw new Error('Email là bắt buộc.')
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Email không hợp lệ.')
  }

  if (!fullName) {
    throw new Error('Họ và tên là bắt buộc.')
  }

  if (!password || password.length < 8) {
    throw new Error('Mật khẩu phải có ít nhất 8 ký tự.')
  }

  if (role !== 'STUDENT' && role !== 'LECTURER') {
    throw new Error('Vai trò không hợp lệ.')
  }

  return {
    email,
    fullName,
    password,
    role,
  }
}

function getErrorMessage(error: unknown): string {
  return getVietnameseErrorMessage(error, 'Đăng ký thất bại. Vui lòng thử lại.')
}

export function useRegister() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onRegister = async (input: RegisterRequestDto) => {
    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const normalizedInput = normalizeRegisterInput(input)
      await register(normalizedInput)

      const params = new URLSearchParams({
        name: normalizedInput.fullName,
        email: normalizedInput.email,
        role: normalizedInput.role,
      })

      navigate(`/register/success?${params.toString()}`, { replace: true })
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    isSubmitting,
    errorMessage,
    onRegister,
  }
}
