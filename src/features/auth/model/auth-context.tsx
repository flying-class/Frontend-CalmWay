import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { loginRequest, logoutRequest, registerRequest } from '../api/authApi'
import { AuthContext, type AuthContextValue } from './context'
import { readAuthSession, writeAuthSession } from './storage'
import type { AuthSession, AuthUser, LoginRequestDto, RegisterRequestDto } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => readAuthSession())

  const persistSession = useCallback((nextSession: AuthSession | null) => {
    setSession(nextSession)
    writeAuthSession(nextSession)
  }, [])

  useEffect(() => {
    const handleSessionChanged = () => {
      setSession(readAuthSession())
    }

    window.addEventListener('auth:session-changed', handleSessionChanged)
    return () => {
      window.removeEventListener('auth:session-changed', handleSessionChanged)
    }
  }, [])

  const login = useCallback(
    async (input: LoginRequestDto): Promise<AuthSession> => {
      const nextSession = await loginRequest(input)
      persistSession(nextSession)
      return nextSession
    },
    [persistSession],
  )

  const register = useCallback(async (input: RegisterRequestDto) => {
    await registerRequest(input)
  }, [])

  const logout = useCallback(async () => {
    if (session?.accessToken) {
      try {
        await logoutRequest(session.accessToken)
      } catch {
        // Always clear local session even if revoke API fails.
      }
    }

    persistSession(null)
  }, [persistSession, session])

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    return session?.user ?? null
  }, [session])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isHydrating: false,
      login,
      register,
      logout,
      refreshUser,
    }),
    [login, logout, refreshUser, register, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
