import { HttpError } from '@shared/api'

const ENGLISH_TO_VIETNAMESE_RULES: Array<{ pattern: RegExp; message: string }> = [
  {
    pattern: /password is too weak|weak password/i,
    message: 'Mật khẩu quá yếu. Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
  },
  {
    pattern: /must be .*8\+?.*(uppercase|lowercase|number|special)/i,
    message: 'Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
  },
  {
    pattern: /invalid (email|credentials|username|password)|wrong password|incorrect password/i,
    message: 'Email hoặc mật khẩu không đúng.',
  },
  {
    pattern: /email already exists|user already exists|already registered|already in use/i,
    message: 'Email đã được đăng ký.',
  },
  {
    pattern: /unauthorized|invalid token|token expired|jwt/i,
    message: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.',
  },
  {
    pattern: /forbidden|access denied|permission denied/i,
    message: 'Bạn không có quyền thực hiện thao tác này.',
  },
  {
    pattern: /not found|resource .* not found/i,
    message: 'Không tìm thấy dữ liệu yêu cầu.',
  },
  {
    pattern: /too many requests|rate limit/i,
    message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
  },
  {
    pattern: /internal server error/i,
    message: 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',
  },
  {
    pattern: /validation failed|bad request|invalid request/i,
    message: 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.',
  },
  {
    pattern: /failed to fetch|network error|timeout|econnrefused|socket hang up/i,
    message: 'Không thể kết nối đến máy chủ. Vui lòng thử lại.',
  },
]

function normalizeMessage(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

function isLikelyVietnamese(message: string): boolean {
  if (/[\u00C0-\u1EF9]/.test(message)) return true
  return /\b(khong|không|vui lòng|dang|đang|dang ky|đăng ký|dang nhap|đăng nhập|mat khau|mật khẩu|tai khoan|tài khoản|that bai|thất bại)\b/i.test(message)
}

function translateKnownEnglishMessage(message: string): string | undefined {
  for (const rule of ENGLISH_TO_VIETNAMESE_RULES) {
    if (rule.pattern.test(message)) {
      return rule.message
    }
  }

  return undefined
}

function extractMessageFromBody(body: unknown): string | undefined {
  if (typeof body === 'string' && body.trim()) return body

  if (Array.isArray(body)) {
    const lines = body.filter((item): item is string => typeof item === 'string' && !!item.trim())
    if (lines.length) return lines.join(', ')
  }

  if (!body || typeof body !== 'object') return undefined
  const record = body as Record<string, unknown>

  const message = record.message
  if (typeof message === 'string' && message.trim()) return message
  if (Array.isArray(message)) {
    const lines = message.filter((item): item is string => typeof item === 'string' && !!item.trim())
    if (lines.length) return lines.join(', ')
  }

  const errors = record.errors
  if (Array.isArray(errors)) {
    const lines = errors.filter((item): item is string => typeof item === 'string' && !!item.trim())
    if (lines.length) return lines.join(', ')
  }

  const error = record.error
  if (typeof error === 'string' && error.trim()) return error

  return undefined
}

function getFallbackByStatus(status: number, fallback: string): string {
  if (status === 0) return 'Không thể kết nối đến máy chủ. Vui lòng thử lại.'
  if (status === 400 || status === 422) return 'Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.'
  if (status === 401) return 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.'
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.'
  if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.'
  if (status === 409) return 'Dữ liệu đã tồn tại hoặc đang xung đột.'
  if (status === 413) return 'Tệp tải lên quá lớn.'
  if (status === 415) return 'Định dạng tệp không được hỗ trợ.'
  if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.'
  if (status >= 500) return 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.'
  return fallback
}

export function translateMessageToVietnamese(rawMessage: string, fallback?: string): string {
  const message = normalizeMessage(rawMessage)
  if (!message) return fallback ?? 'Đã xảy ra lỗi. Vui lòng thử lại.'

  const translated = translateKnownEnglishMessage(message)
  if (translated) return translated
  if (isLikelyVietnamese(message)) return message

  return fallback ?? 'Đã xảy ra lỗi. Vui lòng thử lại.'
}

export function getVietnameseHttpErrorMessage(error: HttpError, fallback: string): string {
  const statusFallback = getFallbackByStatus(error.status, fallback)
  const rawMessage = extractMessageFromBody(error.body)
  if (!rawMessage) return statusFallback

  return translateMessageToVietnamese(rawMessage, statusFallback)
}

export function getVietnameseErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpError) {
    return getVietnameseHttpErrorMessage(error, fallback)
  }

  if (error instanceof Error && error.message.trim()) {
    return translateMessageToVietnamese(error.message, fallback)
  }

  return fallback
}
