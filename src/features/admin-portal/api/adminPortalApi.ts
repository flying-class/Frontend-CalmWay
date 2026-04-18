import { apiClient } from '@shared/api'
import { pickFirstNumber, pickFirstString } from '@shared/lib/pick'
import { normalizeStorageUrlForBrowser, normalizeStorageUrlsForBrowser } from '@shared/lib/storageUrl'

import type {
  AdminDashboardStats,
  AdminClassDetail,
  AdminFinanceDashboard,
  AdminKycRequest,
  AdminKycStats,
  AdminListResult,
  AdminSystemSetting,
  AdminTransaction,
  AdminUser,
  AdminUserStatus,
  DataType,
  ListAdminClassesParams,
  ListAdminKycParams,
  ListAdminTransactionsParams,
  ListAdminUsersParams,
  LookupMomoTransactionInput,
  PaginationMeta,
  ReviewAdminCourseInput,
  ReviewAdminKycRequestInput,
  ReviewAdminPayoutInput,
  UpdateAdminSettingInput,
  UpdateAdminUserStatusInput,
} from '../model/types'

type RecordLike = Record<string, unknown>

function isRecord(value: unknown): value is RecordLike {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function readRecord(value: unknown, key: string): RecordLike | undefined {
  if (!isRecord(value)) return undefined
  const nested = value[key]
  return isRecord(nested) ? nested : undefined
}

function readArray(value: unknown, keys: string[]): unknown[] | undefined {
  if (!isRecord(value)) return undefined

  for (const key of keys) {
    const candidate = value[key]
    if (Array.isArray(candidate)) return candidate
  }

  return undefined
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

function pickFirstNumberish(record: unknown, keys: string[]): number | undefined {
  if (!isRecord(record)) return undefined

  const direct = pickFirstNumber(record, keys)
  if (direct !== undefined) return direct

  for (const key of keys) {
    const parsed = toNumber(record[key])
    if (parsed !== undefined) return parsed
  }

  return undefined
}

function normalizeMeta(payload: unknown): PaginationMeta | undefined {
  if (Array.isArray(payload)) {
    return {
      total: payload.length,
    }
  }

  const source =
    readRecord(payload, 'meta') ??
    readRecord(payload, 'pagination') ??
    readRecord(payload, 'page') ??
    (isRecord(payload) ? payload : undefined)

  if (!source) return undefined

  const page = pickFirstNumberish(source, ['page', 'currentPage', 'pageIndex'])
  const limit = pickFirstNumberish(source, ['limit', 'pageSize', 'size', 'perPage'])
  const total = pickFirstNumberish(source, ['total', 'totalItems', 'count', 'totalCount'])
  const lastPage = pickFirstNumberish(source, ['lastPage', 'last_page', 'pages', 'pageCount', 'totalPages'])

  if (page === undefined && limit === undefined && total === undefined && lastPage === undefined) {
    return undefined
  }

  return {
    page,
    limit,
    total,
    lastPage,
  }
}

function normalizeListPayload(
  payload: unknown,
  candidateArrayKeys: string[],
): { items: RecordLike[]; meta?: PaginationMeta } {
  if (Array.isArray(payload)) {
    return {
      items: payload.filter(isRecord),
      meta: normalizeMeta(payload),
    }
  }

  const directItems = readArray(payload, candidateArrayKeys)
  if (directItems) {
    return {
      items: directItems.filter(isRecord),
      meta: normalizeMeta(payload),
    }
  }

  const nestedContainers = ['data', 'result', 'payload']
    .map((key) => readRecord(payload, key))
    .filter((candidate): candidate is RecordLike => !!candidate)

  for (const container of nestedContainers) {
    const nestedItems = readArray(container, candidateArrayKeys)
    if (nestedItems) {
      return {
        items: nestedItems.filter(isRecord),
        meta: normalizeMeta(payload) ?? normalizeMeta(container),
      }
    }
  }

  return {
    items: [],
    meta: normalizeMeta(payload),
  }
}

function normalizeRole(value?: string): string | undefined {
  if (!value) return undefined

  const normalized = value.toUpperCase()
  if (normalized === 'TEACHER') return 'LECTURER'
  return normalized
}

function normalizeStatus(record: RecordLike): string | undefined {
  const explicitStatus = pickFirstString(record, ['status', 'accountStatus', 'state', 'userStatus'])
  if (explicitStatus) return explicitStatus.toUpperCase()

  const isActive = record.isActive
  if (typeof isActive === 'boolean') return isActive ? 'ACTIVE' : 'INACTIVE'

  return undefined
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && !!item.trim())
}

function normalizeDataType(value: unknown): DataType | undefined {
  if (typeof value !== 'string') return undefined

  const normalized = value.toUpperCase()
  if (
    normalized === 'STRING' ||
    normalized === 'NUMBER' ||
    normalized === 'BOOLEAN' ||
    normalized === 'JSON'
  ) {
    return normalized
  }

  return undefined
}

function toAdminUser(source: RecordLike, index: number): AdminUser {
  const profile = readRecord(source, 'profile')
  const id =
    pickFirstString(source, ['id', '_id', 'userId']) ??
    pickFirstString(profile, ['id', '_id']) ??
    pickFirstString(source, ['email']) ??
    `user-${index + 1}`

  const fullName =
    pickFirstString(source, ['fullName', 'name', 'displayName']) ??
    pickFirstString(profile, ['fullName', 'name'])

  const email = pickFirstString(source, ['email']) ?? pickFirstString(profile, ['email'])
  const role = normalizeRole(
    pickFirstString(source, ['role', 'userRole', 'type']) ??
      pickFirstString(profile, ['role', 'userRole', 'type']),
  )
  const status = normalizeStatus(source)
  const createdAt = pickFirstString(source, ['createdAt', 'created_at', 'joinedAt', 'updatedAt'])
  const isActive = typeof source.isActive === 'boolean' ? source.isActive : undefined

  return {
    id,
    fullName,
    email,
    role,
    status,
    isActive,
    createdAt,
    raw: source,
  }
}

function toAdminKycRequest(source: RecordLike, index: number): AdminKycRequest {
  const user = readRecord(source, 'user') ?? readRecord(source, 'profile')
  const id = pickFirstString(source, ['id', '_id', 'requestId', 'kycRequestId']) ?? `kyc-${index + 1}`

  const secureImageUrl = normalizeStorageUrlForBrowser(pickFirstString(source, [
    'secureImageUrl',
    'secureDocumentUrl',
    'signedDocumentUrl',
    'presignedDocumentUrl',
  ]))
  const secureIdentityCardUrl = normalizeStorageUrlForBrowser(
    pickFirstString(source, ['secureIdentityCardUrl', 'secureImageUrl', 'secureDocumentUrl', 'signedDocumentUrl']),
  )
  const documentUrl = normalizeStorageUrlForBrowser(
    pickFirstString(source, ['documentUrl', 'identityCardUrl', 'idCardUrl']),
  )
  const identityCardUrl = normalizeStorageUrlForBrowser(
    pickFirstString(source, ['identityCardUrl', 'idCardUrl']) ?? documentUrl,
  )
  const documentType = pickFirstString(source, ['documentType'])
  const supportingDocumentUrls = normalizeStorageUrlsForBrowser([
    ...toStringArray(source.supportingDocumentUrls),
    ...toStringArray(source.supportingDocumentPublicUrls),
    ...toStringArray(source.certificateUrls),
    ...toStringArray(source.certificates),
  ])
  const secureSupportingDocumentUrls = normalizeStorageUrlsForBrowser([
    ...toStringArray(source.secureSupportingDocumentUrls),
    ...toStringArray(source.secureCertificateUrls),
  ])
  const certificateUrls = normalizeStorageUrlsForBrowser([
    ...secureSupportingDocumentUrls,
    ...supportingDocumentUrls,
  ])
  const certificateKeys = [
    ...toStringArray(source.certificateKeys),
    ...toStringArray(source.certificateIds),
  ]

  return {
    id,
    userId: pickFirstString(source, ['userId']) ?? pickFirstString(user, ['id', '_id', 'userId']),
    teacherId:
      pickFirstString(source, ['teacherId']) ??
      pickFirstString(source, ['userId']) ??
      pickFirstString(user, ['id', '_id', 'userId']),
    teacherName: pickFirstString(source, ['teacherName', 'fullName', 'name']) ?? pickFirstString(user, ['fullName', 'name']),
    teacherEmail: pickFirstString(source, ['teacherEmail', 'email']) ?? pickFirstString(user, ['email']),
    status: pickFirstString(source, ['status', 'kycStatus', 'state'])?.toUpperCase(),
    documentType,
    secureImageUrl,
    secureIdentityCardUrl,
    documentUrl: secureIdentityCardUrl ?? secureImageUrl ?? documentUrl,
    identityCardKey: pickFirstString(source, ['identityCardKey', 'idCardKey']),
    identityCardUrl: secureIdentityCardUrl ?? secureImageUrl ?? identityCardUrl,
    supportingDocumentUrls: Array.from(new Set(supportingDocumentUrls)),
    secureSupportingDocumentUrls: Array.from(new Set(secureSupportingDocumentUrls)),
    certificateKeys: Array.from(new Set(certificateKeys)),
    certificateUrls: Array.from(new Set(certificateUrls)),
    rejectionReason: pickFirstString(source, ['rejectionReason', 'reason']) ?? null,
    reviewedBy: pickFirstString(source, ['reviewedBy']) ?? null,
    reviewedAt: pickFirstString(source, ['reviewedAt']) ?? null,
    submittedAt: pickFirstString(source, ['submittedAt', 'createdAt', 'updatedAt']),
    createdAt: pickFirstString(source, ['createdAt']),
    raw: source,
  }
}

function toAdminFinanceDashboard(payload: unknown): AdminFinanceDashboard {
  const nestedData = readRecord(payload, 'data')

  const kpisSource =
    readRecord(payload, 'kpis') ??
    readRecord(nestedData, 'kpis')

  const chartSource =
    readArray(payload, ['chartData']) ??
    readArray(nestedData, ['chartData']) ??
    []

  const chartData = chartSource
    .filter(isRecord)
    .map((entry) => ({
      date: pickFirstString(entry, ['date']) ?? '',
      revenue: pickFirstNumberish(entry, ['revenue', 'amount']),
      profit: pickFirstNumberish(entry, ['profit']),
    }))
    .filter((entry) => !!entry.date)

  return {
    kpis: kpisSource
      ? {
          totalGrossRevenue: pickFirstNumberish(kpisSource, ['totalGrossRevenue']),
          netPlatformProfit: pickFirstNumberish(kpisSource, ['netPlatformProfit']),
          instructorEarnings: pickFirstNumberish(kpisSource, ['instructorEarnings']),
          totalOrders: pickFirstNumberish(kpisSource, ['totalOrders']),
          totalPayoutsCompleted: pickFirstNumberish(kpisSource, ['totalPayoutsCompleted']),
          platformLiability: pickFirstNumberish(kpisSource, ['platformLiability']),
        }
      : undefined,
    chartData,
    raw: payload,
  }
}

function toAdminSetting(source: RecordLike, index: number): AdminSystemSetting {
  const key = pickFirstString(source, ['key']) ?? `setting-${index + 1}`

  return {
    key,
    value: String(source.value ?? ''),
    dataType: normalizeDataType(pickFirstString(source, ['dataType'])),
    name: pickFirstString(source, ['name']),
    description: pickFirstString(source, ['description']),
    updatedBy: pickFirstString(source, ['updatedBy']) ?? null,
    updatedAt: pickFirstString(source, ['updatedAt']),
    raw: source,
  }
}

function mapStatusInputToBody(status: AdminUserStatus): UpdateAdminUserStatusInput {
  const normalized = status.toUpperCase()

  if (normalized === 'ACTIVE') {
    return {
      isActive: true,
    }
  }

  return {
    isActive: false,
  }
}

function toAdminClassDetail(payload: unknown): AdminClassDetail {
  const source = isRecord(payload)
    ? payload
    : (readRecord(payload, 'data') ?? readRecord(payload, 'result') ?? readRecord(payload, 'payload') ?? {})

  const subject = readRecord(source, 'subject')

  return {
    id: pickFirstString(source, ['id']) ?? '',
    teacherId: pickFirstString(source, ['teacherId']),
    subjectId: pickFirstString(source, ['subjectId']),
    title: pickFirstString(source, ['title']),
    description: pickFirstString(source, ['description']),
    price: pickFirstNumberish(source, ['price']),
    coverImage: pickFirstString(source, ['coverImage']),
    classCode: pickFirstString(source, ['classCode']),
    invitationToken: pickFirstString(source, ['invitationToken']),
    maxStudents: pickFirstNumberish(source, ['maxStudents']),
    type: pickFirstString(source, ['type']),
    status: pickFirstString(source, ['status']),
    createdAt: pickFirstString(source, ['createdAt']),
    deletedAt: pickFirstString(source, ['deletedAt']) ?? null,
    subject: subject
      ? {
          id: pickFirstString(subject, ['id']),
          name: pickFirstString(subject, ['name']),
        }
      : undefined,
    studentCount: pickFirstNumberish(source, ['studentCount']),
    totalRevenue: pickFirstNumberish(source, ['totalRevenue']),
    raw: source,
  }
}

export async function getAdminDashboardStats(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminDashboardStats | null> {
  const kycStats = await getAdminKycStats(accessToken, undefined, signal)
  const finance = await getAdminFinanceDashboard(accessToken, undefined, signal)

  return {
    kyc: kycStats.summary,
    finance: finance.kpis,
  }
}

export async function listAdminUsers(
  accessToken: string,
  params: ListAdminUsersParams = {},
  signal?: AbortSignal,
): Promise<AdminListResult<AdminUser>> {
  const payload = await apiClient.request<unknown>({
    path: '/admin/users',
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      role: params.role,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const normalized = normalizeListPayload(payload, ['items', 'users', 'rows', 'results', 'data'])

  return {
    items: normalized.items.map((item, index) => toAdminUser(item, index)),
    meta: normalized.meta,
    raw: payload,
  }
}

export async function changeAdminUserStatus(
  accessToken: string,
  userId: string,
  statusOrInput: AdminUserStatus | UpdateAdminUserStatusInput,
  signal?: AbortSignal,
): Promise<unknown> {
  const body = typeof statusOrInput === 'string' ? mapStatusInputToBody(statusOrInput) : statusOrInput

  return apiClient.request<unknown>({
    path: `/admin/users/${encodeURIComponent(userId)}/status`,
    method: 'PATCH',
    body,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function listAdminTransactions(
  accessToken: string,
  params: ListAdminTransactionsParams = {},
  signal?: AbortSignal,
): Promise<AdminListResult<AdminTransaction>> {
  const payload = await apiClient.request<unknown>({
    path: '/admin/finance/transactions',
    method: 'GET',
    query: {
      q: params.q,
      status: params.status,
      startDate: params.startDate,
      endDate: params.endDate,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const normalized = normalizeListPayload(payload, ['items', 'transactions', 'rows', 'results', 'data'])
  const items = normalized.items.map((entry, index) => {
    const course = readRecord(entry, 'course')
    const teacher = readRecord(entry, 'teacher')
    const student = readRecord(entry, 'student')

    return {
      id: pickFirstString(entry, ['id']) ?? `txn-${index + 1}`,
      transactionRef: pickFirstString(entry, ['transactionRef']),
      amount: pickFirstNumberish(entry, ['amount']),
      platformFee: pickFirstNumberish(entry, ['platformFee']),
      instructorRevenue: pickFirstNumberish(entry, ['instructorRevenue']),
      status: pickFirstString(entry, ['status'])?.toUpperCase(),
      paymentMethod: pickFirstString(entry, ['paymentMethod']),
      createdAt: pickFirstString(entry, ['createdAt']),
      course: course
        ? {
            id: pickFirstString(course, ['id']),
            title: pickFirstString(course, ['title']),
          }
        : undefined,
      teacher: teacher
        ? {
            id: pickFirstString(teacher, ['id']),
            email: pickFirstString(teacher, ['email']),
            fullName: pickFirstString(teacher, ['fullName', 'name']),
          }
        : undefined,
      student: student
        ? {
            id: pickFirstString(student, ['id']),
            email: pickFirstString(student, ['email']),
            fullName: pickFirstString(student, ['fullName', 'name']),
          }
        : undefined,
      raw: entry,
    }
  })

  return {
    items,
    meta: normalized.meta,
    raw: payload,
  }
}

export async function listAdminKycRequests(
  accessToken: string,
  params: ListAdminKycParams = {},
  signal?: AbortSignal,
): Promise<AdminListResult<AdminKycRequest>> {
  const payload = await apiClient.request<unknown>({
    path: '/admin/kyc',
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      status: params.status,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const normalized = normalizeListPayload(payload, ['items', 'requests', 'rows', 'results', 'data'])

  return {
    items: normalized.items.map((item, index) => toAdminKycRequest(item, index)),
    meta: normalized.meta,
    raw: payload,
  }
}

export async function getAdminPendingKycCount(
  accessToken: string,
  signal?: AbortSignal,
): Promise<number | undefined> {
  const result = await listAdminKycRequests(
    accessToken,
    {
      page: 1,
      limit: 1,
      status: 'PENDING',
    },
    signal,
  )

  return result.meta?.total ?? result.items.length
}

export async function listAdminPendingKycRequests(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminListResult<AdminKycRequest>> {
  return listAdminKycRequests(
    accessToken,
    {
      page: 1,
      limit: 20,
      status: 'PENDING',
    },
    signal,
  )
}

export async function getAdminKycStats(
  accessToken: string,
  params?: { start?: string; end?: string },
  signal?: AbortSignal,
): Promise<AdminKycStats> {
  const payload = await apiClient.request<unknown>({
    path: '/admin/kyc/stats',
    method: 'GET',
    query: {
      start: params?.start,
      end: params?.end,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const root = isRecord(payload) ? payload : undefined
  const nestedData = readRecord(payload, 'data')
  const summary = readRecord(payload, 'summary') ?? readRecord(nestedData, 'summary')
  const chartData = readRecord(payload, 'chartData') ?? readRecord(nestedData, 'chartData')

  return {
    summary: summary
      ? {
          total: pickFirstNumberish(summary, ['total']),
          pending: pickFirstNumberish(summary, ['pending']),
          approved: pickFirstNumberish(summary, ['approved']),
          rejected: pickFirstNumberish(summary, ['rejected']),
          approvalRate: pickFirstNumberish(summary, ['approvalRate']),
        }
      : undefined,
    chartData: chartData
      ? {
          labels: toStringArray(chartData.labels),
          datasets: Array.isArray(chartData.datasets)
            ? chartData.datasets.map((item) => toNumber(item) ?? 0)
            : undefined,
        }
      : undefined,
    raw: root ?? payload,
  }
}

export async function reviewAdminKycRequest(
  accessToken: string,
  requestId: string,
  input: ReviewAdminKycRequestInput,
  signal?: AbortSignal,
): Promise<unknown> {
  const body: RecordLike = {
    status: input.status,
  }

  if (input.status === 'REJECTED') {
    body.rejectionReason = input.rejectionReason ?? ''
  }

  return apiClient.request<unknown>({
    path: `/admin/kyc/${encodeURIComponent(requestId)}/review`,
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body,
    signal,
  })
}

export async function getAdminFinanceDashboard(
  accessToken: string,
  params?: { startDate?: string; endDate?: string },
  signal?: AbortSignal,
): Promise<AdminFinanceDashboard> {
  const payload = await apiClient.request<unknown>({
    path: '/admin/finance/dashboard',
    method: 'GET',
    query: {
      startDate: params?.startDate,
      endDate: params?.endDate,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toAdminFinanceDashboard(payload)
}

export async function reviewAdminPayout(
  accessToken: string,
  payoutId: string,
  input: ReviewAdminPayoutInput,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/admin/finance/payouts/${encodeURIComponent(payoutId)}/review`,
    method: 'PATCH',
    body: input,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function lookupMomoTransaction(
  _accessToken: string,
  _input: LookupMomoTransactionInput,
  _signal?: AbortSignal,
): Promise<RecordLike | null> {
  void _accessToken
  void _input
  void _signal
  return null
}

export async function listAdminSettings(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AdminListResult<AdminSystemSetting>> {
  const payload = await apiClient.request<unknown>({
    path: '/admin/settings',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const records = Array.isArray(payload)
    ? payload.filter(isRecord)
    : normalizeListPayload(payload, ['items', 'rows', 'results', 'data']).items

  return {
    items: records.map((item, index) => toAdminSetting(item, index)),
    meta: {
      total: records.length,
    },
    raw: payload,
  }
}

export async function updateAdminSetting(
  accessToken: string,
  key: string,
  input: UpdateAdminSettingInput,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/admin/settings/${encodeURIComponent(key)}`,
    method: 'PATCH',
    body: input,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function reviewAdminCourse(
  accessToken: string,
  courseId: string,
  input: ReviewAdminCourseInput,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/admin/courses/${encodeURIComponent(courseId)}/review`,
    method: 'PATCH',
    body: input,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function getAdminClassDetail(
  accessToken: string,
  classId: string,
  signal?: AbortSignal,
): Promise<AdminClassDetail> {
  const payload = await apiClient.request<unknown>({
    path: `/admin/classes/${encodeURIComponent(classId)}`,
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toAdminClassDetail(payload)
}

export async function listAdminClasses(
  accessToken: string,
  params: ListAdminClassesParams = {},
  signal?: AbortSignal,
): Promise<AdminListResult<AdminClassDetail>> {
  const payload = await apiClient.request<unknown>({
    path: '/admin/classes',
    method: 'GET',
    query: {
      q: params.q,
      status: params.status,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const normalized = normalizeListPayload(payload, ['items', 'rows', 'results', 'data'])

  return {
    items: normalized.items.map((item) => toAdminClassDetail(item)),
    meta: normalized.meta,
    raw: payload,
  }
}

export async function pauseAdminClass(
  accessToken: string,
  classId: string,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/admin/classes/${encodeURIComponent(classId)}/pause`,
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function resumeAdminClass(
  accessToken: string,
  classId: string,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/admin/classes/${encodeURIComponent(classId)}/resume`,
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

