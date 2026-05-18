import { apiClient } from '@shared/api'

export type LoginDto = {
  email: string
  password: string
}

export type RegisterDto = {
  email: string
  password: string
  fullName?: string
  role?: string
}

export type AuthResponse = {
  accessToken?: string
  refreshToken?: string
  [key: string]: unknown
}

export function login(body: LoginDto, signal?: AbortSignal) {
  return apiClient.request<AuthResponse>({
    path: '/auth/login',
    method: 'POST',
    body,
    signal,
  })
}

export function register(body: RegisterDto, signal?: AbortSignal) {
  return apiClient.request<AuthResponse>({
    path: '/auth/register',
    method: 'POST',
    body,
    signal,
  })
}
