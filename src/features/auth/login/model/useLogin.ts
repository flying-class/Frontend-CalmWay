import { useState } from 'react'
import { HttpError } from '@shared/api'
import { saveAuthSession } from '@shared/lib/authSession'

import { login, register } from '../api/authApi'

type LoginPayload = {
	email: string
	password: string
}

type RegisterPayload = {
	email: string
	password: string
	fullName?: string
}

function readErrorMessage(error: unknown): string {
	if (error instanceof HttpError) {
		const body = error.body as Record<string, unknown> | undefined
		const fromBody = body?.message
		if (Array.isArray(fromBody)) return fromBody.join(', ')
		if (typeof fromBody === 'string') return fromBody
		return `Yêu cầu thất bại (${error.status})`
	}

	if (error instanceof Error) return error.message
	return 'Đã xảy ra lỗi không xác định'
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
			const data = await login(payload)
			if (data && typeof data === 'object') {
				saveAuthSession(data as Record<string, unknown>)
			}
			setSuccessMessage('Đăng nhập thành công')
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
			const data = await register(payload)
			if (data && typeof data === 'object') {
				saveAuthSession(data as Record<string, unknown>)
			}
			setSuccessMessage('Đăng ký thành công, vui lòng đăng nhập')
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
