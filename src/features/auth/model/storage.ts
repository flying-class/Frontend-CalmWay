import type { AuthSession } from './types'

const authSessionStorageKey = 'flying-class.auth.session'
const authSessionEventName = 'auth:session-changed'

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object'
}

function toSession(value: unknown): AuthSession | null {
  if (!isRecord(value)) return null

  const accessToken = value.accessToken
  if (typeof accessToken !== 'string' || !accessToken.trim()) return null

  const refreshToken = typeof value.refreshToken === 'string' ? value.refreshToken : undefined
  const user = isRecord(value.user) ? value.user : null

  return {
    accessToken,
    refreshToken,
    user,
  }
}

export function readAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(authSessionStorageKey)
    if (!raw) return null
    return toSession(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writeAuthSession(session: AuthSession | null) {
  if (typeof window === 'undefined') return

  if (!session) {
    window.localStorage.removeItem(authSessionStorageKey)
    window.dispatchEvent(new CustomEvent(authSessionEventName, { detail: null }))
    return
  }

  window.localStorage.setItem(authSessionStorageKey, JSON.stringify(session))
  window.dispatchEvent(new CustomEvent(authSessionEventName, { detail: session }))
}
