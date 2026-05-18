export const USER_ROLES = ['STUDENT', 'LECTURER', 'ADMIN'] as const

export type UserRole = (typeof USER_ROLES)[number]
export type RegisterRole = Extract<UserRole, 'STUDENT' | 'LECTURER'>
export type KycStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | null

export type AuthUser = {
  id?: string
  email?: string
  fullName?: string
  role?: UserRole
  kycStatus?: KycStatus
  canAccessDashboard?: boolean
  requiresKycSubmission?: boolean
  isKycPendingReview?: boolean
  rejectionReason?: string | null
  [key: string]: unknown
}

export type AuthSession = {
  accessToken: string
  refreshToken?: string
  user: AuthUser | null
}

export type LoginRequestDto = {
  email: string
  password: string
}

export type RegisterRequestDto = {
  email: string
  password: string
  fullName: string
  role: RegisterRole
}
