import axios from 'axios'
import { getAccessToken } from '../lib/authSession'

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

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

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
}

function getDefaultBaseUrl(): string {
  // Vite injects import.meta.env at build time
  const envBaseUrl = (import.meta as ImportMeta).env?.VITE_API_BASE_URL as string | undefined
  return envBaseUrl?.trim() || '/api'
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

  const shouldUnwrap = (wrapperKey: string) => {
    if (!(wrapperKey in record)) return false
    if (keys.length === 1) return true
    return keys.some((k) => ['success', 'message', 'status', 'statusCode', 'error', 'errors', 'meta'].includes(k))
  }

  if (shouldUnwrap('data')) return record.data
  if (shouldUnwrap('result')) return record.result
  if (shouldUnwrap('payload')) return record.payload

  return data
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? getDefaultBaseUrl()

  return {
    baseUrl,
    async request<T>(opts: RequestOptions): Promise<T> {
      const url = buildUrl(baseUrl, opts.path, opts.query)
      const method: HttpMethod = opts.method ?? 'GET'

      const headers: Record<string, string> = {
        Accept: 'application/json',
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...opts.headers,
      }

      const accessToken = getAccessToken()
      if (accessToken && !headers.Authorization) {
        headers.Authorization = `Bearer ${accessToken}`
      }

      try {
        const response = await axios.request<unknown>({
          url,
          method,
          headers,
          data: opts.body,
          signal: opts.signal,
        })

        return unwrapApiEnvelope(response.data) as T
      } catch (error) {
        if (axios.isAxiosError(error)) {
          if (error.code === 'ERR_CANCELED') {
            throw new DOMException('The operation was aborted.', 'AbortError')
          }

          throw new HttpError(
            `Request failed: ${method} ${opts.path}`,
            error.response?.status ?? 0,
            error.response?.data ?? error.message,
          )
        }

        throw error
      }
    },
  }
}

export const apiClient = createApiClient()
