import { HttpError } from '@shared/api'

export function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException && error.name === 'AbortError'
  ) || (
    !!error &&
    typeof error === 'object' &&
    'name' in error &&
    (error as { name?: string }).name === 'AbortError'
  )
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpError) {
    const bodyMessage = (
      typeof error.body === 'object' &&
      error.body !== null &&
      'message' in error.body &&
      typeof (error.body as { message?: unknown }).message === 'string'
    )
      ? (error.body as { message: string }).message
      : null

    if (error.status > 0) {
      return bodyMessage
        ? `${fallback} (HTTP ${error.status}): ${bodyMessage}`
        : `${fallback} (HTTP ${error.status})`
    }
    return `${fallback} (lỗi mạng)`
  }

  if (error instanceof Error && error.message.trim()) {
    return `${fallback}: ${error.message}`
  }

  return fallback
}

export function formatDateTime(value?: string): string {
  if (!value) return '-'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('vi-VN')
}

export function formatCurrency(value?: number): string {
  if (value === undefined) return '-'

  try {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(value)
  } catch {
    return `${value.toLocaleString('vi-VN')} VND`
  }
}

export function parseOptionalNumber(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined

  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return undefined
  return parsed
}
