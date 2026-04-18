import { HttpError, apiClient, createApiClient, getApiBaseUrl, type RequestOptions } from '@shared/api'
import { pickFirstString } from '@shared/lib/pick'

import { normalizeKycStatus, normalizeRole } from '../model/role'
import type {
  AuthSession,
  AuthUser,
  KycStatus,
  LoginRequestDto,
  RegisterRequestDto,
  RegisterRole,
  UserRole,
} from '../model/types'

type RecordLike = Record<string, unknown>

export type VerifyEmailRequestDto = {
  token: string
}

export type ForgotPasswordRequestDto = {
  email: string
}

export type ForgotPasswordResponseDto = {
  message: string
}

export type ResetPasswordRequestDto = {
  token: string
  newPassword: string
}

export type ResetPasswordResponseDto = {
  message: string
}

export type RegisterResponseDto = {
  id: string
  email: string
  fullName: string
  role: RegisterRole
  message: string
}

export type LoginResponseDto = {
  access_token: string
  refresh_token: string
  user: {
    id: string
    email: string
    role: UserRole
    kycStatus: KycStatus
    canAccessDashboard: boolean
    requiresKycSubmission: boolean
    isKycPendingReview: boolean
  }
}

export type LogoutResponseDto = {
  message: string
}

export type KycSubmitRequestDto = {
  identityCard: File
  supportingDocuments: File[]
}

export type KycSubmitResponseDto = {
  id: string
  userId: string
  identityCardUrl: string
  supportingDocumentUrls: string[]
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  rejectionReason: string | null
  reviewedBy: string | null
  reviewedAt: string | null
  createdAt: string
  updatedAt: string
}

export type LecturerKycApplicationDto = {
  id?: string
  userId?: string
  identityCardUrl?: string
  supportingDocumentUrls: string[]
  status?: Exclude<KycStatus, null>
  rejectionReason?: string | null
  reviewedBy?: string | null
  reviewedAt?: string | null
  createdAt?: string
  updatedAt?: string
  identityCardPublicUrl?: string
  secureIdentityCardUrl?: string
  supportingDocumentPublicUrls: string[]
  secureSupportingDocumentUrls: string[]
}

export type LecturerKycMeResponseDto = {
  submitted: boolean
  status: KycStatus
  canAccessDashboard: boolean
  requiresKycSubmission: boolean
  isKycPendingReview: boolean
  canResubmit: boolean
  application: LecturerKycApplicationDto | null
}

type SubmitKycOptions = {
  signal?: AbortSignal
  timeoutMs?: number
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && !!item.trim())
}

function resolveDevDirectApiBaseUrl(): string | null {
  if (!import.meta.env.DEV) return null

  const env = (import.meta as ImportMeta).env as Record<string, string | undefined>
  const proxyTarget = env.VITE_DEV_PROXY_TARGET?.trim()
  if (!proxyTarget || !/^https?:\/\//i.test(proxyTarget)) return null

  const configuredBase = getApiBaseUrl().trim()
  if (!configuredBase || /^https?:\/\//i.test(configuredBase)) return null

  const normalizedBase = configuredBase.startsWith('/') ? configuredBase : `/${configuredBase}`
  return `${proxyTarget.replace(/\/+$/, '')}${normalizedBase}`
}

function isRecord(value: unknown): value is RecordLike {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function readRecord(value: unknown, key: string): RecordLike | undefined {
  if (!isRecord(value)) return undefined
  const candidate = value[key]
  return isRecord(candidate) ? candidate : undefined
}

function readOptionalBoolean(source: RecordLike | undefined, keys: string[]): boolean | undefined {
  if (!source) return undefined

  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return value !== 0
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase()
      if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true
      if (normalized === 'false' || normalized === '0' || normalized === 'no') return false
    }
  }

  return undefined
}

function extractAccessToken(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  const direct = pickFirstString(payload, ['accessToken', 'access_token', 'token'])
  if (direct) return direct

  const nestedData = readRecord(payload, 'data')
  const fromData = pickFirstString(nestedData, ['accessToken', 'access_token', 'token'])
  if (fromData) return fromData

  const nestedTokens = readRecord(payload, 'tokens')
  return pickFirstString(nestedTokens, ['accessToken', 'access_token', 'token'])
}

function extractRefreshToken(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  const direct = pickFirstString(payload, ['refreshToken', 'refresh_token'])
  if (direct) return direct

  const nestedData = readRecord(payload, 'data')
  const fromData = pickFirstString(nestedData, ['refreshToken', 'refresh_token'])
  if (fromData) return fromData

  const nestedTokens = readRecord(payload, 'tokens')
  return pickFirstString(nestedTokens, ['refreshToken', 'refresh_token'])
}

function parseJwtPayload(token: string | undefined): RecordLike | undefined {
  if (!token) return undefined
  const parts = token.split('.')
  if (parts.length < 2) return undefined

  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')
    const decoded = atob(padded)
    const parsed = JSON.parse(decoded) as unknown
    return isRecord(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}

function extractUser(payload: unknown, accessToken?: string): AuthUser | null {
  const nestedUser =
    readRecord(payload, 'user') ??
    readRecord(payload, 'profile') ??
    readRecord(payload, 'account') ??
    readRecord(payload, 'data')

  const jwtPayload = parseJwtPayload(accessToken)

  const roleFromPayload = normalizeRole(
    pickFirstString(nestedUser ?? payload, ['role', 'userRole', 'type']) ??
      pickFirstString(jwtPayload, ['role', 'userRole', 'type']),
  )
  const kycStatusFromPayload = normalizeKycStatus(
    pickFirstString(nestedUser ?? payload, ['kycStatus']) ?? pickFirstString(jwtPayload, ['kycStatus']),
  )
  const userSource = nestedUser ?? (isRecord(payload) ? payload : {})
  const canAccessDashboard =
    readOptionalBoolean(userSource, ['canAccessDashboard']) ?? readOptionalBoolean(jwtPayload, ['canAccessDashboard'])
  const requiresKycSubmission =
    readOptionalBoolean(userSource, ['requiresKycSubmission']) ?? readOptionalBoolean(jwtPayload, ['requiresKycSubmission'])
  const isKycPendingReview =
    readOptionalBoolean(userSource, ['isKycPendingReview']) ?? readOptionalBoolean(jwtPayload, ['isKycPendingReview'])
  const emailFromSource = pickFirstString(userSource, ['email'])
  const emailFromJwt = pickFirstString(jwtPayload, ['email'])
  const idFromJwt = pickFirstString(jwtPayload, ['sub', 'id', 'userId'])

  const merged: AuthUser = {
    ...(isRecord(userSource) ? userSource : {}),
    ...(idFromJwt ? { id: pickFirstString(userSource, ['id']) ?? idFromJwt } : {}),
    ...(emailFromJwt && !emailFromSource ? { email: emailFromJwt } : {}),
    ...(roleFromPayload ? { role: roleFromPayload } : {}),
    ...(kycStatusFromPayload !== undefined ? { kycStatus: kycStatusFromPayload } : {}),
    ...(canAccessDashboard !== undefined ? { canAccessDashboard } : {}),
    ...(requiresKycSubmission !== undefined ? { requiresKycSubmission } : {}),
    ...(isKycPendingReview !== undefined ? { isKycPendingReview } : {}),
  }

  const hasMeaningfulField =
    !!merged.id ||
    !!merged.email ||
    !!merged.role ||
    merged.kycStatus !== undefined ||
    merged.canAccessDashboard !== undefined ||
    merged.requiresKycSubmission !== undefined ||
    merged.isKycPendingReview !== undefined
  return hasMeaningfulField ? merged : null
}

function normalizeKycApplication(payload: unknown): LecturerKycApplicationDto | null {
  if (!isRecord(payload)) return null

  const status = normalizeKycStatus(pickFirstString(payload, ['status']))

  return {
    id: pickFirstString(payload, ['id']),
    userId: pickFirstString(payload, ['userId']),
    identityCardUrl: pickFirstString(payload, ['identityCardUrl']),
    supportingDocumentUrls: toStringArray(payload.supportingDocumentUrls),
    status: status ?? undefined,
    rejectionReason: pickFirstString(payload, ['rejectionReason']) ?? null,
    reviewedBy: pickFirstString(payload, ['reviewedBy']) ?? null,
    reviewedAt: pickFirstString(payload, ['reviewedAt']) ?? null,
    createdAt: pickFirstString(payload, ['createdAt']),
    updatedAt: pickFirstString(payload, ['updatedAt']),
    identityCardPublicUrl: pickFirstString(payload, ['identityCardPublicUrl']),
    secureIdentityCardUrl: pickFirstString(payload, ['secureIdentityCardUrl']),
    supportingDocumentPublicUrls: toStringArray(payload.supportingDocumentPublicUrls),
    secureSupportingDocumentUrls: toStringArray(payload.secureSupportingDocumentUrls),
  }
}

function normalizeLecturerKycMe(payload: unknown): LecturerKycMeResponseDto {
  const source = isRecord(payload) ? payload : {}
  const application = normalizeKycApplication(source.application)
  const normalizedStatus = normalizeKycStatus(
    pickFirstString(source, ['status']) ?? application?.status,
  )

  const submitted =
    readOptionalBoolean(source, ['submitted']) ??
    Boolean(application)

  const canAccessDashboard =
    readOptionalBoolean(source, ['canAccessDashboard']) ??
    (normalizedStatus === 'APPROVED')

  const requiresKycSubmission =
    readOptionalBoolean(source, ['requiresKycSubmission']) ??
    (!submitted || normalizedStatus === 'REJECTED' || normalizedStatus === null)

  const isKycPendingReview =
    readOptionalBoolean(source, ['isKycPendingReview']) ??
    (normalizedStatus === 'PENDING')

  const canResubmit =
    readOptionalBoolean(source, ['canResubmit']) ??
    (!submitted || normalizedStatus === 'REJECTED' || normalizedStatus === null)

  return {
    submitted,
    status: normalizedStatus ?? null,
    canAccessDashboard,
    requiresKycSubmission,
    isKycPendingReview,
    canResubmit,
    application,
  }
}

function resolveAbsoluteUrl(path: string): string {
  const base = getApiBaseUrl().replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  if (/^https?:\/\//i.test(base)) {
    return `${base}${normalizedPath}`
  }

  const withLeadingSlash = `${base}${normalizedPath}`.startsWith('/')
    ? `${base}${normalizedPath}`
    : `/${base}${normalizedPath}`

  if (typeof window === 'undefined') {
    return withLeadingSlash
  }

  return `${window.location.origin}${withLeadingSlash}`
}

export function getVerifyEmailBackendUrl(token: string): string {
  const verifyUrl = new URL(resolveAbsoluteUrl('/auth/verify'))
  verifyUrl.searchParams.set('token', token)
  return verifyUrl.toString()
}



function normalizeRegisterPayload(body: RegisterRequestDto): RegisterRequestDto {
  const email = body.email.trim().toLowerCase()
  const fullName = body.fullName.trim().replace(/\s+/g, ' ')
  const password = body.password
  const role = body.role

  if (!email) {
    throw new Error('Email là bắt buộc.')
  }

  if (!fullName) {
    throw new Error('Họ và tên là bắt buộc.')
  }

  if (!password || password.length < 8) {
    throw new Error('Mật khẩu phải có ít nhất 8 ký tự.')
  }

  if (role !== 'STUDENT' && role !== 'LECTURER') {
    throw new Error('Vai trò không hợp lệ.')
  }

  return {
    email,
    fullName,
    password,
    role,
  }
}

export async function registerRequest(body: RegisterRequestDto, signal?: AbortSignal): Promise<RegisterResponseDto> {
  const normalized = normalizeRegisterPayload(body)

  return apiClient.request<RegisterResponseDto>({
    path: '/auth/register',
    method: 'POST',
    body: {
      email: normalized.email,
      fullName: normalized.fullName,
      password: normalized.password,
      role: normalized.role,
    },
    signal,
  })
}

export async function loginRequest(body: LoginRequestDto, signal?: AbortSignal): Promise<AuthSession> {
  const payload = await apiClient.request<unknown>({
    path: '/auth/login',
    method: 'POST',
    body,
    signal,
  })

  const accessToken = extractAccessToken(payload)
  if (!accessToken) {
    throw new Error('Pháº£n há»“i Ä‘Äƒng nháº­p khÃ´ng cÃ³ access token.')
  }

  return {
    accessToken,
    refreshToken: extractRefreshToken(payload),
    user: extractUser(payload, accessToken),
  }
}

export async function logoutRequest(accessToken: string, signal?: AbortSignal): Promise<LogoutResponseDto> {
  return apiClient.request<LogoutResponseDto>({
    path: '/auth/logout',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function forgotPasswordRequest(
  body: ForgotPasswordRequestDto,
  signal?: AbortSignal,
): Promise<ForgotPasswordResponseDto> {
  return apiClient.request<ForgotPasswordResponseDto>({
    path: '/auth/forgot-password',
    method: 'POST',
    body,
    signal,
  })
}

export async function resetPasswordRequest(
  body: ResetPasswordRequestDto,
  signal?: AbortSignal,
): Promise<ResetPasswordResponseDto> {
  return apiClient.request<ResetPasswordResponseDto>({
    path: '/auth/reset-password',
    method: 'POST',
    body,
    signal,
  })
}

export async function submitKycDocument(
  accessToken: string,
  body: KycSubmitRequestDto,
  options?: SubmitKycOptions,
): Promise<KycSubmitResponseDto> {
  if (!body.identityCard) {
    throw new Error('Vui lòng chọn 1 ảnh/tệp CCCD/CMND.')
  }

  if (!Array.isArray(body.supportingDocuments) || body.supportingDocuments.length < 1) {
    throw new Error('Vui lòng chọn ít nhất 1 tài liệu hỗ trợ.')
  }

  if (body.supportingDocuments.length > 10) {
    throw new Error('Tối đa 10 tài liệu hỗ trợ cho mỗi lần nộp.')
  }

  const formData = new FormData()
  formData.append('identityCard', body.identityCard)
  body.supportingDocuments.forEach((file) => {
    formData.append('supportingDocuments', file)
  })

  const requestOptions: RequestOptions = {
    path: '/kyc/submit',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
    signal: options?.signal,
    timeoutMs: options?.timeoutMs,
  }

  try {
    return await apiClient.request<KycSubmitResponseDto>(requestOptions)
  } catch (error) {
    const directBaseUrl = resolveDevDirectApiBaseUrl()
    if (!(error instanceof HttpError) || error.status !== 0 || !directBaseUrl) {
      throw error
    }

    if (import.meta.env.DEV) {
      console.warn('[KYC] Retry submit via direct backend URL', directBaseUrl)
    }

    const directClient = createApiClient({ baseUrl: directBaseUrl })
    const fallbackTimeoutMs = Math.min(options?.timeoutMs ?? 30_000, 15_000)
    return directClient.request<KycSubmitResponseDto>({
      ...requestOptions,
      timeoutMs: fallbackTimeoutMs,
    })
  }
}

export async function getLecturerKycMe(
  accessToken: string,
  signal?: AbortSignal,
): Promise<LecturerKycMeResponseDto> {
  const payload = await apiClient.request<unknown>({
    path: '/kyc/me',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return normalizeLecturerKycMe(payload)
}



