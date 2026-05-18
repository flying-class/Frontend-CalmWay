import { pickFirstString } from '@shared/lib/pick'

import type { AuthUser, KycStatus, UserRole } from './types'

const roleHomePathMap: Record<UserRole, string> = {
  STUDENT: '/dashboard',
  LECTURER: '/lecturer/kyc-submit',
  ADMIN: '/admin/kyc',
}

function toOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value !== 'string') return undefined

  const normalized = value.trim().toLowerCase()
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false
  return undefined
}

function readOptionalBooleanFlag(user: AuthUser | null | undefined, key: string): boolean | undefined {
  if (!user || !(key in user)) return undefined
  return toOptionalBoolean(user[key])
}

export function normalizeKycStatus(value: unknown): KycStatus | undefined {
  if (value === null) return null
  if (typeof value !== 'string') return undefined

  const normalized = value.trim().toUpperCase()
  if (normalized === 'PENDING' || normalized === 'APPROVED' || normalized === 'REJECTED') {
    return normalized
  }

  return undefined
}

export function getKycStatusFromUser(user: AuthUser | null | undefined): KycStatus | undefined {
  if (!user) return undefined
  return normalizeKycStatus(user.kycStatus)
}

export function canLecturerAccessDashboard(user: AuthUser | null | undefined): boolean {
  return readOptionalBooleanFlag(user, 'canAccessDashboard') === true
}

export function requiresLecturerKycSubmission(user: AuthUser | null | undefined): boolean {
  return readOptionalBooleanFlag(user, 'requiresKycSubmission') === true
}

export function isLecturerKycPendingReview(user: AuthUser | null | undefined): boolean {
  return readOptionalBooleanFlag(user, 'isKycPendingReview') === true
}

export function getLecturerHomePath(user: AuthUser | null | undefined): string {
  if (canLecturerAccessDashboard(user)) {
    return '/instructor/dashboard'
  }

  if (requiresLecturerKycSubmission(user)) {
    return '/lecturer/kyc-submit'
  }

  if (isLecturerKycPendingReview(user)) {
    return '/lecturer/kyc-pending'
  }

  const kycStatus = getKycStatusFromUser(user)
  if (kycStatus === 'APPROVED') return '/instructor/dashboard'
  if (kycStatus === 'PENDING') return '/lecturer/kyc-pending'

  return '/lecturer/kyc-submit'
}

export function normalizeRole(value: unknown): UserRole | undefined {
  if (typeof value !== 'string') return undefined
  const normalized = value.trim().toUpperCase()
  if (normalized === 'STUDENT' || normalized === 'LECTURER' || normalized === 'ADMIN') {
    return normalized
  }
  if (normalized === 'TEACHER') return 'LECTURER'
  return undefined
}

export function getRoleFromUser(user: AuthUser | null | undefined): UserRole | undefined {
  if (!user) return undefined
  const rawRole = pickFirstString(user, ['role', 'userRole', 'type'])
  return normalizeRole(rawRole)
}

export function getHomePathByRole(role: UserRole): string {
  return roleHomePathMap[role]
}

export function getHomePathForUser(user: AuthUser | null | undefined): string | undefined {
  const role = getRoleFromUser(user)
  if (!role) return undefined
  if (role === 'LECTURER') return getLecturerHomePath(user)
  return getHomePathByRole(role)
}
