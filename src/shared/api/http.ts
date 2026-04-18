import axios from 'axios'

export class HttpError extends Error {
  status: number
  body: unknown

  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.body = body
  }
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type RecordLike = Record<string, unknown>

type StoredAuthSession = {
  accessToken: string
  refreshToken?: string
  user?: unknown
}

const AUTH_SESSION_STORAGE_KEY = 'flying-class.auth.session'
const AUTH_SESSION_EVENT = 'auth:session-changed'
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000
const AUTH_REFRESH_TIMEOUT_MS = 10_000

let refreshPromise: Promise<string | null> | null = null

export type ApiClientOptions = {
  baseUrl?: string
}

export type RequestOptions = {
  method?: HttpMethod
  path: string
  query?: Record<string, string | number | boolean | null | undefined>
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
  timeoutMs?: number
}

function isRecord(value: unknown): value is RecordLike {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function readRecord(value: unknown, key: string): RecordLike | undefined {
  if (!isRecord(value)) return undefined
  const nested = value[key]
  return isRecord(nested) ? nested : undefined
}

function readString(record: RecordLike | undefined, keys: string[]): string | undefined {
  if (!record) return undefined

  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) {
      return value
    }
  }

  return undefined
}

function extractAccessToken(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  const direct = readString(payload, ['accessToken', 'access_token', 'token'])
  if (direct) return direct

  const nestedData = readRecord(payload, 'data')
  const fromData = readString(nestedData, ['accessToken', 'access_token', 'token'])
  if (fromData) return fromData

  const nestedTokens = readRecord(payload, 'tokens')
  return readString(nestedTokens, ['accessToken', 'access_token', 'token'])
}

function extractRefreshToken(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  const direct = readString(payload, ['refreshToken', 'refresh_token'])
  if (direct) return direct

  const nestedData = readRecord(payload, 'data')
  const fromData = readString(nestedData, ['refreshToken', 'refresh_token'])
  if (fromData) return fromData

  const nestedTokens = readRecord(payload, 'tokens')
  return readString(nestedTokens, ['refreshToken', 'refresh_token'])
}

function readStoredSession(): StoredAuthSession | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed)) return null

    const accessToken = parsed.accessToken
    if (typeof accessToken !== 'string' || !accessToken.trim()) return null

    const refreshToken = typeof parsed.refreshToken === 'string' ? parsed.refreshToken : undefined

    return {
      accessToken,
      refreshToken,
      user: parsed.user,
    }
  } catch {
    return null
  }
}

function publishSessionChange(session: StoredAuthSession | null) {
  if (typeof window === 'undefined') return

  window.dispatchEvent(
    new CustomEvent<StoredAuthSession | null>(AUTH_SESSION_EVENT, {
      detail: session,
    }),
  )
}

function writeStoredSession(session: StoredAuthSession | null) {
  if (typeof window === 'undefined') return

  if (!session) {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
    publishSessionChange(null)
    return
  }

  window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session))
  publishSessionChange(session)
}

export function getApiBaseUrl(): string {
  const env = (import.meta as ImportMeta).env as Record<string, string | undefined>
  const viteBaseUrl = env.VITE_API_BASE_URL
  const nextPublicBaseUrl = env.NEXT_PUBLIC_API_URL

  return viteBaseUrl?.trim() || nextPublicBaseUrl?.trim() || '/api/v1'
}

function buildUrl(baseUrl: string, path: string, query?: RequestOptions['query']): string {
  const normalizedBase = baseUrl.replace(/\/$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const isAbsoluteBase = /^https?:\/\//i.test(normalizedBase)
  const basePath = `${normalizedBase}${normalizedPath}`

  if (!query) return basePath

  if (isAbsoluteBase) {
    const url = new URL(basePath)
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue
      url.searchParams.set(key, String(value))
    }
    return url.toString()
  }

  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue
    searchParams.set(key, String(value))
  }

  const queryString = searchParams.toString()
  return queryString ? `${basePath}?${queryString}` : basePath
}

function unwrapApiEnvelope(data: unknown): unknown {
  if (!data || typeof data !== 'object') return data
  const record = data as Record<string, unknown>
  const keys = Object.keys(record)
  const wrapperMetaKeys = new Set([
    'success',
    'message',
    'status',
    'statusCode',
    'error',
    'errors',
    'timestamp',
    'path',
  ])

  const shouldUnwrap = (wrapperKey: string) => {
    if (!(wrapperKey in record)) return false
    if (keys.length === 1) return true

    const nonWrapperKeys = keys.filter((key) => key !== wrapperKey)
    return nonWrapperKeys.length > 0 && nonWrapperKeys.every((key) => wrapperMetaKeys.has(key))
  }

  if (shouldUnwrap('data')) return record.data
  if (shouldUnwrap('result')) return record.result
  if (shouldUnwrap('payload')) return record.payload

  return data
}

function toHttpError(error: unknown, method: HttpMethod, path: string): HttpError {
  if (axios.isAxiosError(error)) {
    return new HttpError(
      `Request failed: ${method} ${path}`,
      error.response?.status ?? 0,
      error.response?.data ?? error.message,
    )
  }

  return new HttpError(`Request failed: ${method} ${path}`, 0, error)
}

function shouldRefreshOn401(method: HttpMethod, path: string, authorization: string | undefined): boolean {
  if (!authorization?.trim().toLowerCase().startsWith('bearer ')) return false

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const isRefreshEndpoint = method === 'POST' && normalizedPath === '/auth/refresh'

  return !isRefreshEndpoint
}

function isPublicAuthPath(pathname: string): boolean {
  return (
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/auth/reset-password') ||
    pathname.startsWith('/auth/verify')
  )
}

function redirectToLoginFrom401() {
  if (typeof window === 'undefined') return
  if (isPublicAuthPath(window.location.pathname)) return

  const from = `${window.location.pathname}${window.location.search}${window.location.hash}`
  const target = `/login?from=${encodeURIComponent(from)}`
  const current = `${window.location.pathname}${window.location.search}`
  if (current === target) return

  window.location.assign(target)
}

async function refreshAccessToken(baseUrl: string): Promise<string | null> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const session = readStoredSession()
    const refreshToken = session?.refreshToken

    if (!session?.accessToken || !refreshToken) {
      writeStoredSession(null)
      return null
    }

    try {
      const url = buildUrl(baseUrl, '/auth/refresh')
      const response = await axios.request<unknown>({
        url,
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${refreshToken}`,
        },
        timeout: AUTH_REFRESH_TIMEOUT_MS,
      })

      const payload = unwrapApiEnvelope(response.data)
      const nextAccessToken = extractAccessToken(payload)
      if (!nextAccessToken) {
        writeStoredSession(null)
        return null
      }

      const nextRefreshToken = extractRefreshToken(payload) ?? refreshToken
      const nextSession: StoredAuthSession = {
        ...session,
        accessToken: nextAccessToken,
        refreshToken: nextRefreshToken,
      }

      writeStoredSession(nextSession)
      return nextAccessToken
    } catch {
      writeStoredSession(null)
      redirectToLoginFrom401()
      return null
    }
  })()

  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

function hasHeaderKey(headers: Record<string, string>, key: string): boolean {
  const target = key.toLowerCase()
  return Object.keys(headers).some((headerKey) => headerKey.toLowerCase() === target)
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? getApiBaseUrl()

  return {
    baseUrl,
    async request<T>(opts: RequestOptions): Promise<T> {
      const url = buildUrl(baseUrl, opts.path, opts.query)
      const method: HttpMethod = opts.method ?? 'GET'

      const bodyIsFormData = typeof FormData !== 'undefined' && opts.body instanceof FormData
      const incomingHeaders = opts.headers ?? {}

      const headers: Record<string, string> = {
        Accept: 'application/json',
        ...(opts.body !== undefined && !bodyIsFormData && !hasHeaderKey(incomingHeaders, 'Content-Type')
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...incomingHeaders,
      }

      const execute = async (requestHeaders: Record<string, string>) => {
        const response = await axios.request<unknown>({
          url,
          method,
          headers: requestHeaders,
          data: opts.body,
          signal: opts.signal,
          timeout: opts.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS,
        })

        return unwrapApiEnvelope(response.data) as T
      }

      try {
        return await execute(headers)
      } catch (error) {
        if (axios.isAxiosError(error) && error.code === 'ERR_CANCELED') {
          throw new DOMException('The operation was aborted.', 'AbortError')
        }

        const status = axios.isAxiosError(error) ? error.response?.status : undefined
        const authorizationHeader = headers.Authorization ?? headers.authorization

        if (status === 401 && shouldRefreshOn401(method, opts.path, authorizationHeader)) {
          const refreshedAccessToken = await refreshAccessToken(baseUrl)

          if (refreshedAccessToken) {
            const retryHeaders = {
              ...headers,
              Authorization: `Bearer ${refreshedAccessToken}`,
            }

            try {
              return await execute(retryHeaders)
            } catch (retryError) {
              if (axios.isAxiosError(retryError) && retryError.code === 'ERR_CANCELED') {
                throw new DOMException('The operation was aborted.', 'AbortError')
              }

              const retryStatus = axios.isAxiosError(retryError) ? retryError.response?.status : undefined
              if (retryStatus === 401) {
                redirectToLoginFrom401()
              }

              throw toHttpError(retryError, method, opts.path)
            }
          }

          redirectToLoginFrom401()
        }

        throw toHttpError(error, method, opts.path)
      }
    },
  }
}

export const apiClient = createApiClient()
