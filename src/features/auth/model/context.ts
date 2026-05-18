import { createContext } from 'react'

import type { AuthSession, AuthUser, LoginRequestDto, RegisterRequestDto } from './types'

export type AuthContextValue = {
  session: AuthSession | null
  isHydrating: boolean
  login: (input: LoginRequestDto) => Promise<AuthSession>
  register: (input: RegisterRequestDto) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<AuthUser | null>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
