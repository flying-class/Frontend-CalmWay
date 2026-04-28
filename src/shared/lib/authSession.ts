const ACCESS_TOKEN_KEY = 'accessToken'
const REFRESH_TOKEN_KEY = 'refreshToken'
const AUTH_USER_ID_KEY = 'authUserId'
const AUTH_USER_NAME_KEY = 'authUserName'

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.')
  if (parts.length < 2) return null

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const json = atob(padded)
    const parsed = JSON.parse(json) as unknown
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function readString(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = obj[key]
    if (typeof value === 'string' && value.trim().length > 0) return value
  }
  return undefined
}

function extractUserIdFromObject(obj: Record<string, unknown>): string | undefined {
  const directId = readString(obj, ['id', 'userId', '_id', 'sub'])
  if (directId) return directId

  const user = obj.user
  if (user && typeof user === 'object') {
    return readString(user as Record<string, unknown>, ['id', 'userId', '_id'])
  }

  return undefined
}

function extractUserNameFromObject(obj: Record<string, unknown>): string | undefined {
  const directName = readString(obj, ['fullName', 'name', 'displayName', 'username'])
  if (directName) return directName

  const user = obj.user
  if (user && typeof user === 'object') {
    return readString(user as Record<string, unknown>, ['fullName', 'name', 'displayName', 'username'])
  }

  return undefined
}

export function saveAuthSession(data: Record<string, unknown>) {
  const accessToken = data.accessToken
  if (typeof accessToken === 'string' && accessToken.length > 0) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)

    const payload = decodeJwtPayload(accessToken)
    if (payload) {
      const tokenUserId = readString(payload, ['sub', 'userId', 'id'])
      if (tokenUserId) localStorage.setItem(AUTH_USER_ID_KEY, tokenUserId)

      const tokenUserName = readString(payload, ['fullName', 'name', 'displayName', 'preferred_username'])
      if (tokenUserName) localStorage.setItem(AUTH_USER_NAME_KEY, tokenUserName)
    }
  }

  const refreshToken = data.refreshToken
  if (typeof refreshToken === 'string' && refreshToken.length > 0) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }

  const userId = extractUserIdFromObject(data)
  if (userId) {
    localStorage.setItem(AUTH_USER_ID_KEY, userId)
  }

  const userName = extractUserNameFromObject(data)
  if (userName) {
    localStorage.setItem(AUTH_USER_NAME_KEY, userName)
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getAuthUserId(): string | null {
  const storedUserId = localStorage.getItem(AUTH_USER_ID_KEY)
  if (storedUserId && storedUserId.trim().length > 0) return storedUserId

  const accessToken = getAccessToken()
  if (!accessToken) return null

  const payload = decodeJwtPayload(accessToken)
  if (!payload) return null

  const tokenUserId = readString(payload, ['sub', 'userId', 'id'])
  if (!tokenUserId) return null

  localStorage.setItem(AUTH_USER_ID_KEY, tokenUserId)
  return tokenUserId
}

export function getAuthUserName(): string | null {
  const storedUserName = localStorage.getItem(AUTH_USER_NAME_KEY)
  if (storedUserName && storedUserName.trim().length > 0) return storedUserName

  const accessToken = getAccessToken()
  if (!accessToken) return null

  const payload = decodeJwtPayload(accessToken)
  if (!payload) return null

  const tokenUserName = readString(payload, ['fullName', 'name', 'displayName', 'preferred_username'])
  if (!tokenUserName) return null

  localStorage.setItem(AUTH_USER_NAME_KEY, tokenUserName)
  return tokenUserName
}

export function clearAuthSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_ID_KEY)
  localStorage.removeItem(AUTH_USER_NAME_KEY)
}
