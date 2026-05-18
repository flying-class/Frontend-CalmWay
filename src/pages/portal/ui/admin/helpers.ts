import { pickFirstNumber } from '@shared/lib/pick'
import { normalizeStorageUrlForBrowser } from '@shared/lib/storageUrl'

import type { AdminDashboardStats } from '@features/admin-portal'

const STATUS_LABEL_MAP: Record<string, string> = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Không hoạt động',
  SUSPENDED: 'Tạm khóa',
  BANNED: 'Đã khóa',
  PENDING: 'Chờ xử lý',
  PENDING_REVIEW: 'Chờ duyệt',
  UNDER_REVIEW: 'Đang duyệt',
  IN_REVIEW: 'Đang duyệt',
  SUBMITTED: 'Đã nộp',
  PROCESSING: 'Đang xử lý',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Đã từ chối',
  COMPLETED: 'Hoàn tất',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
  REFUNDED: 'Đã hoàn tiền',
  UNKNOWN: 'Không xác định',
}

const ROLE_LABEL_MAP: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  LECTURER: 'Giảng viên',
  STUDENT: 'Học viên',
}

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

export function formatDateTime(value?: string): string {
  if (!value) return 'Không có'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('vi-VN')
}

export function formatCurrency(amount?: number, currency?: string): string {
  if (amount === undefined) return 'Không có'
  const normalizedCurrency = (currency ?? 'VND').toUpperCase()
  try {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: normalizedCurrency,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${amount.toLocaleString('vi-VN')} ${normalizedCurrency}`
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function readStatNumber(stats: AdminDashboardStats | null, keys: string[]): number | undefined {
  if (!stats) return undefined

  const direct = pickFirstNumber(stats, keys)
  if (direct !== undefined) return direct

  for (const nestedKey of ['overview', 'summary', 'users', 'finance', 'kyc']) {
    const nested = stats[nestedKey]
    if (!isRecord(nested)) continue
    const nestedValue = pickFirstNumber(nested, keys)
    if (nestedValue !== undefined) return nestedValue
  }

  return undefined
}

export function readStorageBaseUrl(): string | undefined {
  const env = (import.meta as ImportMeta).env
  const storageUrl =
    env.NEXT_PUBLIC_STORAGE_URL?.trim() ||
    env.VITE_STORAGE_BASE_URL?.trim()

  if (!storageUrl) return undefined
  return storageUrl.replace(/\/+$/, '')
}

export function buildStorageObjectUrl(baseUrl: string | undefined, objectKey: string | undefined): string | undefined {
  if (!objectKey) return undefined
  if (/^https?:\/\//i.test(objectKey)) return normalizeStorageUrlForBrowser(objectKey)
  if (!baseUrl) return undefined
  return normalizeStorageUrlForBrowser(`${baseUrl}/${objectKey.replace(/^\/+/, '')}`)
}

export function getBadgeClassName(status: string | undefined, styles: Record<string, string>): string {
  const normalizedStatus = status?.toUpperCase() ?? 'UNKNOWN'
  if (['ACTIVE', 'APPROVED', 'SUCCESS', 'COMPLETED'].includes(normalizedStatus)) {
    return `${styles.badge} ${styles.badgeActive}`
  }
  if (['BANNED', 'REJECTED', 'FAILED'].includes(normalizedStatus)) {
    return `${styles.badge} ${styles.badgeBanned}`
  }
  if (['SUSPENDED', 'INACTIVE'].includes(normalizedStatus)) {
    return `${styles.badge} ${styles.badgeSuspended}`
  }
  if (
    normalizedStatus === 'PENDING' ||
    normalizedStatus === 'PROCESSING' ||
    normalizedStatus === 'PENDING_REVIEW' ||
    normalizedStatus === 'UNDER_REVIEW' ||
    normalizedStatus === 'IN_REVIEW' ||
    normalizedStatus === 'SUBMITTED'
  ) {
    return `${styles.badge} ${styles.badgePending}`
  }
  return `${styles.badge} ${styles.badgeDefault}`
}

export function formatStatusLabel(status: string | undefined): string {
  const normalizedStatus = status?.toUpperCase() ?? 'UNKNOWN'
  return STATUS_LABEL_MAP[normalizedStatus] ?? normalizedStatus
}

export function formatRoleLabel(role: string | undefined): string {
  const normalizedRole = role?.toUpperCase()
  if (!normalizedRole) return 'Không có'
  return ROLE_LABEL_MAP[normalizedRole] ?? normalizedRole
}
