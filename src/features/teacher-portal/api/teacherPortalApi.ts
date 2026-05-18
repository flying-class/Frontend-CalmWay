
import axios from 'axios'

import { HttpError, apiClient, getApiBaseUrl } from '@shared/api'
import { pickFirstNumber, pickFirstString } from '@shared/lib/pick'
import { normalizeStorageUrlForBrowser } from '@shared/lib/storageUrl'

import type {
  AiAssistantChatInput,
  AiAssistantChatResult,
  AiAssistantModelsResult,
  ClassChatMessage,
  ClassMemberStatus,
  ClassStatus,
  CloudDocLesson,
  CreateClassMemberInput,
  CreateCloudDocInput,
  CreateTeacherClassInput,
  DownloadResult,
  TeacherClass,
  TeacherClassDashboardStats,
  TeacherClassMember,
  TeacherClassMembersResult,
  TeacherClassReviewDetailed,
  TeacherProfileSnapshot,
  TeacherRevenueByCourse,
  TeacherRevenueMonthlyItem,
  TeacherRevenueSummary,
  TeacherStudentDetail,
  TeacherStudentListItem,
  TeacherStudentsListResult,
  TeacherStudentsOverviewStats,
  TeacherSubject,
  TrashCleanupResult,
  UpdateTeacherClassInput,
  UpdateTeacherProfileInput,
  UpdateTeacherProfileResult,
} from '../model'

type RecordLike = Record<string, unknown>
type ApiQueryValue = string | number | boolean | null | undefined
type ApiQuery = Record<string, ApiQueryValue>

function isRecord(value: unknown): value is RecordLike {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function readRecord(value: unknown, key: string): RecordLike | undefined {
  if (!isRecord(value)) return undefined
  const nested = value[key]
  return isRecord(nested) ? nested : undefined
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

function pickFirstNumberish(source: unknown, keys: string[]): number | undefined {
  if (!isRecord(source)) return undefined

  const direct = pickFirstNumber(source, keys)
  if (direct !== undefined) return direct

  for (const key of keys) {
    const parsed = toNumber(source[key])
    if (parsed !== undefined) return parsed
  }

  return undefined
}

function pickFirstBooleanish(source: unknown, keys: string[]): boolean | undefined {
  if (!isRecord(source)) return undefined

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

function readArrayCandidate(value: unknown, keys: string[]): unknown[] | undefined {
  if (Array.isArray(value)) return value
  if (!isRecord(value)) return undefined

  for (const key of keys) {
    const candidate = value[key]
    if (Array.isArray(candidate)) return candidate
  }

  return undefined
}

function normalizeRecordArray(payload: unknown, keys: string[]): RecordLike[] {
  const candidates: unknown[] = [payload]

  if (isRecord(payload)) {
    candidates.push(payload.data, payload.result, payload.payload)

    const nestedData = readRecord(payload, 'data')
    const nestedResult = readRecord(payload, 'result')
    const nestedPayload = readRecord(payload, 'payload')

    if (nestedData) candidates.push(nestedData)
    if (nestedResult) candidates.push(nestedResult)
    if (nestedPayload) candidates.push(nestedPayload)
  }

  for (const candidate of candidates) {
    const arrayCandidate = readArrayCandidate(candidate, keys)
    if (arrayCandidate) {
      return arrayCandidate.filter(isRecord)
    }
  }

  return []
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  const normalized = value
    .filter((item): item is string => typeof item === 'string' && !!item.trim())
    .map((item) => item.trim())

  return Array.from(new Set(normalized))
}

function normalizeClassStatus(value: string | undefined): ClassStatus | undefined {
  if (!value) return undefined
  const normalized = value.trim().toUpperCase()
  if (normalized === 'ACTIVE' || normalized === 'PENDING_DELETE') return normalized
  return undefined
}

function normalizeClassMemberStatus(value: string | undefined): ClassMemberStatus | undefined {
  if (!value) return undefined
  const normalized = value.trim().toUpperCase()
  if (normalized === 'ACTIVE' || normalized === 'DROPPED') return normalized
  return undefined
}

function buildAbsoluteApiUrl(path: string): string {
  const base = getApiBaseUrl().trim().replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  if (/^https?:\/\//i.test(base)) {
    return `${base}${normalizedPath}`
  }

  const prefixed = `${base}${normalizedPath}`.startsWith('/')
    ? `${base}${normalizedPath}`
    : `/${base}${normalizedPath}`

  if (typeof window === 'undefined') {
    return prefixed
  }

  return `${window.location.origin}${prefixed}`
}

function buildQueryString(query?: ApiQuery): string {
  if (!query) return ''

  const searchParams = new URLSearchParams()

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null) return
    searchParams.set(key, String(value))
  })

  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

function toHttpError(error: unknown, method: string, path: string): HttpError {
  if (axios.isAxiosError(error)) {
    return new HttpError(
      `Request failed: ${method} ${path}`,
      error.response?.status ?? 0,
      error.response?.data ?? error.message,
    )
  }

  return new HttpError(`Request failed: ${method} ${path}`, 0, error)
}

function pickNestedString(source: unknown, keys: string[], nestedKeys: string[]): string | undefined {
  const direct = pickFirstString(source, keys)
  if (direct) return direct

  for (const nestedKey of nestedKeys) {
    const nested = readRecord(source, nestedKey)
    const fromNested = pickFirstString(nested, keys)
    if (fromNested) return fromNested
  }

  return undefined
}

function toTeacherProfileSnapshot(payload: unknown): TeacherProfileSnapshot {
  const source = isRecord(payload) ? payload : {}
  const profileSource = readRecord(source, 'profile') ?? {}
  const kycSource = readRecord(source, 'kyc') ?? readRecord(source, 'kycApplication') ?? null

  return {
    id: pickFirstString(source, ['id']),
    email: pickFirstString(source, ['email']),
    role: pickFirstString(source, ['role']),
    status: pickFirstString(source, ['status']),
    isVerified: pickFirstBooleanish(source, ['isVerified']),
    isActive: pickFirstBooleanish(source, ['isActive']),
    banReason: pickFirstString(source, ['banReason']) ?? null,
    createdAt: pickFirstString(source, ['createdAt']),
    updatedAt: pickFirstString(source, ['updatedAt']),
    profile: {
      id: pickFirstString(profileSource, ['id']),
      fullName: pickFirstString(profileSource, ['fullName', 'name']),
      phone: pickFirstString(profileSource, ['phone']),
      avatar: normalizeStorageUrlForBrowser(pickFirstString(profileSource, ['avatar'])),
      bio: pickFirstString(profileSource, ['bio']),
      identifyCardUrl: normalizeStorageUrlForBrowser(
        pickFirstString(profileSource, ['identifyCardUrl', 'identityCardUrl', 'identify_card_url']),
      ),
      updatedAt: pickFirstString(profileSource, ['updatedAt']),
    },
    kyc: kycSource
      ? {
          id: pickFirstString(kycSource, ['id']),
          status: pickFirstString(kycSource, ['status']),
          rejectionReason: pickFirstString(kycSource, ['rejectionReason']) ?? null,
          createdAt: pickFirstString(kycSource, ['createdAt']),
          updatedAt: pickFirstString(kycSource, ['updatedAt']),
        }
      : null,
    raw: payload,
  }
}

function toTeacherRevenueByCourse(source: RecordLike): TeacherRevenueByCourse {
  return {
    courseId: pickFirstString(source, ['courseId', 'id']),
    courseTitle: pickFirstString(source, ['courseTitle', 'title']),
    studentCount: pickFirstNumberish(source, ['studentCount', 'students']),
    revenue: pickFirstNumberish(source, ['revenue', 'total']),
  }
}

function toTeacherRevenueSummary(payload: unknown): TeacherRevenueSummary {
  const source = isRecord(payload) ? payload : {}
  const revenueByCourse = normalizeRecordArray(payload, ['revenueByCourse', 'courses'])

  return {
    totalRevenue: pickFirstNumberish(source, ['totalRevenue', 'revenue']),
    totalCourses: pickFirstNumberish(source, ['totalCourses', 'coursesCount']),
    totalStudents: pickFirstNumberish(source, ['totalStudents', 'studentsCount']),
    totalOrders: pickFirstNumberish(source, ['totalOrders', 'ordersCount']),
    revenueByCourse: revenueByCourse.map((item) => toTeacherRevenueByCourse(item)),
    raw: payload,
  }
}

function toTeacherRevenueMonthly(payload: unknown): TeacherRevenueMonthlyItem[] {
  const records = normalizeRecordArray(payload, ['items', 'months', 'data'])

  if (!records.length && Array.isArray(payload)) {
    return payload
      .map((item) => ({
        month: toNumber(isRecord(item) ? item.month : undefined) ?? 0,
        total: toNumber(isRecord(item) ? item.total : undefined) ?? 0,
      }))
      .filter((entry) => entry.month >= 1 && entry.month <= 12)
  }

  return records
    .map((item) => ({
      month: pickFirstNumberish(item, ['month']) ?? 0,
      total: pickFirstNumberish(item, ['total', 'value']) ?? 0,
    }))
    .filter((entry) => entry.month >= 1 && entry.month <= 12)
}
function toTeacherStudentProfile(source: unknown) {
  const profile = readRecord(source, 'profile') ?? (isRecord(source) ? source : {})

  return {
    fullName: pickFirstString(profile, ['fullName', 'name']),
    phone: pickFirstString(profile, ['phone']),
    avatar: normalizeStorageUrlForBrowser(pickFirstString(profile, ['avatar'])),
    bio: pickFirstString(profile, ['bio']),
  }
}

function toTeacherStudentPurchaseCourse(source: RecordLike) {
  return {
    courseId: pickFirstString(source, ['courseId', 'id']),
    courseTitle: pickFirstString(source, ['courseTitle', 'title']),
    paidAmount: pickFirstNumberish(source, ['paidAmount', 'amount']),
    instructorRevenue: pickFirstNumberish(source, ['instructorRevenue', 'revenue']),
    purchasedAt: pickFirstString(source, ['purchasedAt', 'createdAt']),
  }
}

function toTeacherStudentListItem(source: RecordLike, index: number): TeacherStudentListItem {
  const id = pickFirstString(source, ['id', 'studentId', 'userId']) ?? `student-${index + 1}`
  const purchasedCourseItems = normalizeRecordArray(source.purchasedCourses, ['data'])

  return {
    id,
    email: pickFirstString(source, ['email']),
    isVerified: pickFirstBooleanish(source, ['isVerified']),
    createdAt: pickFirstString(source, ['createdAt']),
    profile: toTeacherStudentProfile(source),
    purchasedCoursesCount: pickFirstNumberish(source, ['purchasedCoursesCount']),
    totalSpent: pickFirstNumberish(source, ['totalSpent']),
    purchasedCourses: purchasedCourseItems.map((item) => toTeacherStudentPurchaseCourse(item)),
    raw: source,
  }
}

function toTeacherStudentsListResult(payload: unknown): TeacherStudentsListResult {
  const source = isRecord(payload) ? payload : {}
  const records = normalizeRecordArray(payload, ['data', 'items', 'students', 'rows'])

  return {
    data: records.map((item, index) => toTeacherStudentListItem(item, index)),
    total: pickFirstNumberish(source, ['total', 'count', 'totalCount']) ?? records.length,
    skip: pickFirstNumberish(source, ['skip', 'offset']) ?? 0,
    take: pickFirstNumberish(source, ['take', 'limit', 'pageSize']) ?? records.length,
    raw: payload,
  }
}

function toTeacherStudentsOverviewStats(payload: unknown): TeacherStudentsOverviewStats {
  const source = isRecord(payload) ? payload : {}

  return {
    totalStudents: pickFirstNumberish(source, ['totalStudents']),
    totalOrders: pickFirstNumberish(source, ['totalOrders']),
    totalRevenue: pickFirstNumberish(source, ['totalRevenue']),
    repeatStudents: pickFirstNumberish(source, ['repeatStudents']),
    raw: payload,
  }
}

function toTeacherStudentDetail(payload: unknown): TeacherStudentDetail {
  const source = isRecord(payload) ? payload : {}
  const id = pickFirstString(source, ['id', 'studentId', 'userId']) ?? 'unknown-student'
  const metrics = readRecord(source, 'metrics') ?? {}
  const purchaseHistory = normalizeRecordArray(source.purchaseHistory, ['data'])

  return {
    id,
    email: pickFirstString(source, ['email']),
    isVerified: pickFirstBooleanish(source, ['isVerified']),
    createdAt: pickFirstString(source, ['createdAt']),
    updatedAt: pickFirstString(source, ['updatedAt']),
    profile: toTeacherStudentProfile(source),
    metrics: {
      purchasedCoursesCount: pickFirstNumberish(metrics, ['purchasedCoursesCount']),
      totalSpent: pickFirstNumberish(metrics, ['totalSpent']),
    },
    purchaseHistory: purchaseHistory.map((entry) => {
      const course = readRecord(entry, 'course') ?? {}
      return {
        id: pickFirstString(entry, ['id']),
        amount: pickFirstNumberish(entry, ['amount']),
        instructorRevenue: pickFirstNumberish(entry, ['instructorRevenue']),
        paymentMethod: pickFirstString(entry, ['paymentMethod']),
        transactionRef: pickFirstString(entry, ['transactionRef']),
        purchasedAt: pickFirstString(entry, ['purchasedAt', 'createdAt']),
        course: {
          id: pickFirstString(course, ['id']),
          title: pickFirstString(course, ['title']),
          thumbnailUrl: normalizeStorageUrlForBrowser(pickFirstString(course, ['thumbnailUrl', 'thumbnail'])),
        },
      }
    }),
    raw: payload,
  }
}

function toTeacherSubject(source: RecordLike, index: number): TeacherSubject {
  const id = pickFirstString(source, ['id', 'subjectId']) ?? `subject-${index + 1}`

  return {
    id,
    name: pickFirstString(source, ['name']),
    description: pickFirstString(source, ['description']),
    raw: source,
  }
}

function toTeacherClass(source: RecordLike, index: number): TeacherClass {
  const subject = readRecord(source, 'subject')
  const id = pickFirstString(source, ['id', 'classId']) ?? `class-${index + 1}`

  return {
    id,
    teacherId: pickFirstString(source, ['teacherId']),
    subjectId: pickFirstString(source, ['subjectId']),
    title: pickFirstString(source, ['title']),
    description: pickFirstString(source, ['description']),
    price: pickFirstNumberish(source, ['price']),
    coverImage: normalizeStorageUrlForBrowser(pickFirstString(source, ['coverImage', 'cover_image'])),
    classCode: pickFirstString(source, ['classCode', 'class_code']),
    invitationToken: pickFirstString(source, ['invitationToken', 'invitation_token']),
    maxStudents: pickFirstNumberish(source, ['maxStudents', 'max_students']),
    type: pickFirstString(source, ['type']) as TeacherClass['type'],
    status: normalizeClassStatus(pickFirstString(source, ['status'])),
    createdAt: pickFirstString(source, ['createdAt', 'created_at']),
    deletedAt: pickFirstString(source, ['deletedAt', 'deleted_at']) ?? null,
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

function toTeacherClassDashboardStats(payload: unknown): TeacherClassDashboardStats {
  const source = isRecord(payload) ? payload : {}
  const popularClass = readRecord(source, 'popularClass')

  return {
    totalClasses: pickFirstNumberish(source, ['totalClasses']),
    totalStudents: pickFirstNumberish(source, ['totalStudents']),
    totalRevenue: pickFirstNumberish(source, ['totalRevenue']),
    averageRating: pickFirstNumberish(source, ['averageRating']),
    popularClass: popularClass
      ? {
          id: pickFirstString(popularClass, ['id']),
          title: pickFirstString(popularClass, ['title']),
          studentCount: pickFirstNumberish(popularClass, ['studentCount']),
        }
      : undefined,
    raw: payload,
  }
}

function toTeacherClassReviewDetailed(source: RecordLike, index: number): TeacherClassReviewDetailed {
  const classInfo = readRecord(source, 'class')
  const student = readRecord(source, 'student')
  const id = pickFirstString(source, ['id']) ?? `review-${index + 1}`

  return {
    id,
    rating: pickFirstNumberish(source, ['rating']),
    content: pickFirstString(source, ['content']),
    createdAt: pickFirstString(source, ['createdAt']),
    classInfo: {
      id: pickFirstString(classInfo, ['id']),
      title: pickFirstString(classInfo, ['title']),
    },
    student: {
      id: pickFirstString(student, ['id']),
      email: pickFirstString(student, ['email']),
      fullName: pickFirstString(student, ['fullName', 'name']),
      avatar: normalizeStorageUrlForBrowser(pickFirstString(student, ['avatar'])),
    },
    raw: source,
  }
}

function toTeacherClassMember(source: RecordLike, index: number): TeacherClassMember {
  const student = readRecord(source, 'student')
  const id = pickFirstString(source, ['id']) ?? `member-${index + 1}`

  return {
    id,
    classId: pickFirstString(source, ['classId']),
    studentId: pickFirstString(source, ['studentId']),
    status: normalizeClassMemberStatus(pickFirstString(source, ['status'])),
    joinedAt: pickFirstString(source, ['joinedAt']),
    droppedAt: pickFirstString(source, ['droppedAt']) ?? null,
    student: {
      id: pickFirstString(student, ['id', 'studentId']),
      email: pickFirstString(student, ['email']),
      isVerified: pickFirstBooleanish(student, ['isVerified']),
      isActive: pickFirstBooleanish(student, ['isActive']),
      createdAt: pickFirstString(student, ['createdAt']),
      fullName: pickFirstString(student, ['fullName', 'name']),
      avatar: normalizeStorageUrlForBrowser(pickFirstString(student, ['avatar'])),
      phone: pickFirstString(student, ['phone']),
    },
    raw: source,
  }
}

function toTeacherClassMembersResult(payload: unknown): TeacherClassMembersResult {
  const source = isRecord(payload) ? payload : {}
  const classInfo = readRecord(source, 'class')
  const records = normalizeRecordArray(payload, ['data', 'items', 'members'])

  return {
    classInfo: {
      id: pickFirstString(classInfo, ['id']),
      title: pickFirstString(classInfo, ['title']),
      status: normalizeClassStatus(pickFirstString(classInfo, ['status'])),
    },
    total: pickFirstNumberish(source, ['total']) ?? records.length,
    activeCount: pickFirstNumberish(source, ['activeCount']) ?? 0,
    droppedCount: pickFirstNumberish(source, ['droppedCount']) ?? 0,
    data: records.map((item, index) => toTeacherClassMember(item, index)),
    raw: payload,
  }
}
function toCloudDocLesson(source: RecordLike, index: number): CloudDocLesson {
  const metadata = readRecord(source, 'metadata')
  const id = pickFirstString(source, ['id', 'lessonId']) ?? `cloud-doc-${index + 1}`

  return {
    id,
    classId: pickFirstString(source, ['classId']),
    title: pickFirstString(source, ['title']),
    url: pickFirstString(source, ['url']),
    contentType: pickFirstString(source, ['contentType']) as CloudDocLesson['contentType'],
    orderIndex: pickFirstNumberish(source, ['orderIndex']),
    metadata: metadata
      ? {
          displayMode: pickFirstString(metadata, ['displayMode']),
          fileType: pickFirstString(metadata, ['fileType']),
          originalUrl: pickFirstString(metadata, ['originalUrl']),
        }
      : undefined,
    createdAt: pickFirstString(source, ['createdAt']),
    updatedAt: pickFirstString(source, ['updatedAt']),
    raw: source,
  }
}

function toClassChatMessage(source: RecordLike, index: number): ClassChatMessage {
  const sender = readRecord(source, 'sender')
  const id = pickFirstString(source, ['id']) ?? `message-${index + 1}`

  return {
    id,
    classId: pickFirstString(source, ['classId']),
    senderId: pickFirstString(source, ['senderId']),
    content: pickFirstString(source, ['content']),
    createdAt: pickFirstString(source, ['createdAt']),
    sender: sender
      ? {
          id: pickFirstString(sender, ['id']),
          email: pickFirstString(sender, ['email']),
          fullName: pickFirstString(sender, ['fullName', 'name']),
          avatar: normalizeStorageUrlForBrowser(pickFirstString(sender, ['avatar'])),
        }
      : undefined,
    raw: source,
  }
}

function extractFilename(contentDisposition: string | undefined): string | undefined {
  if (!contentDisposition) return undefined

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).trim()
    } catch {
      return utf8Match[1].trim()
    }
  }

  const simpleMatch = contentDisposition.match(/filename="?([^";]+)"?/i)
  if (simpleMatch?.[1]) return simpleMatch[1].trim()

  return undefined
}

async function downloadAuthorized(path: string, accessToken: string, signal?: AbortSignal): Promise<DownloadResult> {
  const url = buildAbsoluteApiUrl(path)

  try {
    const response = await axios.request<Blob>({
      url,
      method: 'GET',
      responseType: 'blob',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal,
    })

    const contentDisposition =
      (response.headers['content-disposition'] as string | undefined) ??
      (response.headers['Content-Disposition'] as string | undefined)

    const contentType =
      (response.headers['content-type'] as string | undefined) ??
      (response.headers['Content-Type'] as string | undefined)

    return {
      blob: response.data,
      filename: extractFilename(contentDisposition),
      contentType,
    }
  } catch (error) {
    throw toHttpError(error, 'GET', path)
  }
}

function buildClassPayload(body: CreateTeacherClassInput | UpdateTeacherClassInput): RecordLike {
  const payload: RecordLike = {}

  if (body.title !== undefined) payload.title = body.title
  if (body.description !== undefined) payload.description = body.description
  if (body.price !== undefined) payload.price = body.price
  if (body.type !== undefined) payload.type = body.type
  if (body.maxStudents !== undefined) payload.maxStudents = body.maxStudents
  if (body.subjectId !== undefined) payload.subjectId = body.subjectId

  return payload
}

function buildClassFormData(body: CreateTeacherClassInput | UpdateTeacherClassInput): FormData {
  const formData = new FormData()

  if (body.title !== undefined) formData.append('title', body.title)
  if (body.description !== undefined) formData.append('description', body.description)
  if (body.price !== undefined) formData.append('price', String(body.price))
  if (body.type !== undefined) formData.append('type', body.type)
  if (body.maxStudents !== undefined) formData.append('maxStudents', String(body.maxStudents))
  if (body.subjectId !== undefined) formData.append('subjectId', body.subjectId)
  if (body.coverImageFile) formData.append('coverImage', body.coverImageFile)

  return formData
}

function hasProfileFiles(input: UpdateTeacherProfileInput): boolean {
  return Boolean(input.avatarFile || input.identityCardFile || input.degreeFiles?.length)
}

function buildProfilePayload(input: UpdateTeacherProfileInput): RecordLike {
  const payload: RecordLike = {}
  const fullName = input.fullName?.trim()
  const phone = input.phone?.trim()
  const bio = input.bio?.trim()

  if (fullName) payload.fullName = fullName
  if (phone) payload.phone = phone
  if (bio) payload.bio = bio

  return payload
}

function buildProfileFormData(input: UpdateTeacherProfileInput): FormData {
  const formData = new FormData()
  const fullName = input.fullName?.trim()
  const phone = input.phone?.trim()
  const bio = input.bio?.trim()

  if (fullName) formData.append('fullName', fullName)
  if (phone) formData.append('phone', phone)
  if (bio) formData.append('bio', bio)

  if (input.avatarFile) {
    formData.append('avatarFile', input.avatarFile)
  }

  if (input.identityCardFile) {
    formData.append('identityCardFile', input.identityCardFile)
  }

  if (input.degreeFiles?.length) {
    input.degreeFiles.forEach((file) => {
      formData.append('supportingDocuments', file)
    })
  }

  return formData
}

export async function getAiAssistantModels(accessToken: string, signal?: AbortSignal): Promise<AiAssistantModelsResult> {
  const payload = await apiClient.request<unknown>({
    path: '/ai-assistant/models',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const directModels = isRecord(payload) ? toStringArray(payload.models) : []
  const modelsFromData = toStringArray(readRecord(payload, 'data')?.models)
  const modelsFromResult = toStringArray(readRecord(payload, 'result')?.models)
  const nestedModels = modelsFromData.length ? modelsFromData : modelsFromResult

  const fallbackRecords = normalizeRecordArray(payload, ['models'])
  const fallbackStrings = fallbackRecords
    .map((item) => pickFirstString(item, ['id', 'name']))
    .filter((item): item is string => !!item)

  return {
    models: directModels.length
      ? directModels
      : nestedModels.length
        ? nestedModels
        : Array.from(new Set(fallbackStrings)),
    raw: payload,
  }
}

export async function chatWithAiAssistant(
  accessToken: string,
  input: AiAssistantChatInput,
  signal?: AbortSignal,
): Promise<AiAssistantChatResult> {
  const trimmedMessage = input.message.trim()
  if (!trimmedMessage) {
    throw new Error('Message is required.')
  }

  const body: RecordLike | FormData = input.file
    ? (() => {
        const formData = new FormData()
        formData.append('message', trimmedMessage)
        formData.append('file', input.file as Blob)
        return formData
      })()
    : {
        message: trimmedMessage,
      }

  const payload = await apiClient.request<unknown>({
    path: '/ai-assistant/chat',
    method: 'POST',
    body,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const reply =
    pickFirstString(payload, ['reply', 'message']) ??
    pickNestedString(payload, ['reply', 'message'], ['data', 'result']) ??
    ''

  return {
    reply,
    raw: payload,
  }
}
export async function getTeacherProfile(accessToken: string, signal?: AbortSignal): Promise<TeacherProfileSnapshot> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/profile',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherProfileSnapshot(payload)
}

export async function updateTeacherProfile(
  accessToken: string,
  input: UpdateTeacherProfileInput,
  signal?: AbortSignal,
): Promise<UpdateTeacherProfileResult> {
  const body = hasProfileFiles(input)
    ? buildProfileFormData(input)
    : buildProfilePayload(input)

  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/profile',
    method: 'PUT',
    body,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const source = isRecord(payload) ? payload : {}

  return {
    profile: readRecord(source, 'profile') ?? null,
    kycApplication: readRecord(source, 'kycApplication') ?? null,
    raw: payload,
  }
}

export async function getTeacherRevenueSummary(accessToken: string, signal?: AbortSignal): Promise<TeacherRevenueSummary> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/revenue/summary',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherRevenueSummary(payload)
}

export async function getTeacherRevenueMonthly(
  accessToken: string,
  year?: number,
  signal?: AbortSignal,
): Promise<TeacherRevenueMonthlyItem[]> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/revenue/monthly',
    method: 'GET',
    query: {
      year,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherRevenueMonthly(payload)
}

export async function listTeacherStudents(
  accessToken: string,
  params: { skip?: number; take?: number; query?: string },
  signal?: AbortSignal,
): Promise<TeacherStudentsListResult> {
  const q = params.query?.trim()
  const hasQuery = Boolean(q)
  const path = hasQuery ? '/teachers/me/students/search/query' : '/teachers/me/students'

  const payload = await apiClient.request<unknown>({
    path,
    method: 'GET',
    query: {
      q: hasQuery ? q : undefined,
      skip: params.skip,
      take: params.take,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherStudentsListResult(payload)
}

export async function getTeacherStudentsOverviewStats(
  accessToken: string,
  signal?: AbortSignal,
): Promise<TeacherStudentsOverviewStats> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/students/stats/overview',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherStudentsOverviewStats(payload)
}

export async function getTeacherStudentDetail(
  accessToken: string,
  studentId: string,
  signal?: AbortSignal,
): Promise<TeacherStudentDetail> {
  const payload = await apiClient.request<unknown>({
    path: `/teachers/me/students/${encodeURIComponent(studentId)}`,
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherStudentDetail(payload)
}

export function exportTeacherStudentsAll(accessToken: string, signal?: AbortSignal): Promise<DownloadResult> {
  return downloadAuthorized('/teachers/me/students/export/all', accessToken, signal)
}

export function exportTeacherStudentsByCourse(
  accessToken: string,
  courseId: string,
  signal?: AbortSignal,
): Promise<DownloadResult> {
  return downloadAuthorized(`/teachers/me/students/export/course/${encodeURIComponent(courseId)}`, accessToken, signal)
}

export async function getTeacherClassSubjects(accessToken: string, signal?: AbortSignal): Promise<TeacherSubject[]> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/classes/subjects',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const records = normalizeRecordArray(payload, ['data', 'items', 'subjects'])
  return records.map((item, index) => toTeacherSubject(item, index))
}

export async function getTeacherClassReviewsDetailed(
  accessToken: string,
  signal?: AbortSignal,
): Promise<TeacherClassReviewDetailed[]> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/classes/reviews/detailed',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const records = normalizeRecordArray(payload, ['data', 'items', 'reviews'])
  return records.map((item, index) => toTeacherClassReviewDetailed(item, index))
}

export async function createTeacherClass(
  accessToken: string,
  input: CreateTeacherClassInput,
  signal?: AbortSignal,
): Promise<TeacherClass> {
  const body = input.coverImageFile ? buildClassFormData(input) : buildClassPayload(input)

  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/classes',
    method: 'POST',
    body,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherClass(isRecord(payload) ? payload : {}, 0)
}
export async function listTeacherClasses(accessToken: string, signal?: AbortSignal): Promise<TeacherClass[]> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/classes',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const records = normalizeRecordArray(payload, ['data', 'items', 'classes'])
  return records.map((item, index) => toTeacherClass(item, index))
}

export async function getTeacherClassesDashboardStats(
  accessToken: string,
  signal?: AbortSignal,
): Promise<TeacherClassDashboardStats> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/classes/dashboard/stats',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherClassDashboardStats(payload)
}

export async function listTeacherClassesTrash(accessToken: string, signal?: AbortSignal): Promise<TeacherClass[]> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/classes/trash',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const records = normalizeRecordArray(payload, ['data', 'items', 'classes'])
  return records.map((item, index) => toTeacherClass(item, index))
}

export async function cleanupTeacherClassesTrash(accessToken: string, signal?: AbortSignal): Promise<TrashCleanupResult> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/classes/trash/cleanup',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return {
    deletedCount: pickFirstNumberish(payload, ['deletedCount']),
    message: pickNestedString(payload, ['message'], ['data', 'result']),
    raw: payload,
  }
}

export function exportTeacherClassesAll(accessToken: string, signal?: AbortSignal): Promise<DownloadResult> {
  return downloadAuthorized('/teachers/me/classes/export/all', accessToken, signal)
}

export function exportTeacherClassMembersCsv(
  accessToken: string,
  classId: string,
  signal?: AbortSignal,
): Promise<DownloadResult> {
  return downloadAuthorized(`/teachers/me/classes/export/${encodeURIComponent(classId)}/members`, accessToken, signal)
}

export async function getTeacherClassDetail(
  accessToken: string,
  classId: string,
  signal?: AbortSignal,
): Promise<TeacherClass> {
  const payload = await apiClient.request<unknown>({
    path: `/teachers/me/classes/${encodeURIComponent(classId)}`,
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherClass(isRecord(payload) ? payload : {}, 0)
}

async function updateTeacherClassByMethod(
  method: 'PATCH' | 'PUT',
  accessToken: string,
  classId: string,
  input: UpdateTeacherClassInput,
  signal?: AbortSignal,
): Promise<TeacherClass> {
  const body = input.coverImageFile ? buildClassFormData(input) : buildClassPayload(input)

  const payload = await apiClient.request<unknown>({
    path: `/teachers/me/classes/${encodeURIComponent(classId)}`,
    method,
    body,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherClass(isRecord(payload) ? payload : {}, 0)
}

export function patchTeacherClass(
  accessToken: string,
  classId: string,
  input: UpdateTeacherClassInput,
  signal?: AbortSignal,
): Promise<TeacherClass> {
  return updateTeacherClassByMethod('PATCH', accessToken, classId, input, signal)
}

export function putTeacherClass(
  accessToken: string,
  classId: string,
  input: UpdateTeacherClassInput,
  signal?: AbortSignal,
): Promise<TeacherClass> {
  return updateTeacherClassByMethod('PUT', accessToken, classId, input, signal)
}

export async function deleteTeacherClass(accessToken: string, classId: string, signal?: AbortSignal): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/teachers/me/classes/${encodeURIComponent(classId)}`,
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function restoreTeacherClass(accessToken: string, classId: string, signal?: AbortSignal): Promise<TeacherClass> {
  const payload = await apiClient.request<unknown>({
    path: `/teachers/me/classes/${encodeURIComponent(classId)}/restore`,
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherClass(isRecord(payload) ? payload : {}, 0)
}

export async function createTeacherClassMember(
  accessToken: string,
  input: CreateClassMemberInput,
  signal?: AbortSignal,
): Promise<TeacherClassMember> {
  const payload = await apiClient.request<unknown>({
    path: '/teachers/me/class-members',
    method: 'POST',
    body: input,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherClassMember(isRecord(payload) ? payload : {}, 0)
}

export async function listTeacherClassMembers(
  accessToken: string,
  classId: string,
  status?: ClassMemberStatus,
  signal?: AbortSignal,
): Promise<TeacherClassMembersResult> {
  const payload = await apiClient.request<unknown>({
    path: `/teachers/me/class-members/class/${encodeURIComponent(classId)}`,
    method: 'GET',
    query: {
      status,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toTeacherClassMembersResult(payload)
}

export async function removeTeacherClassMember(
  accessToken: string,
  classId: string,
  studentId: string,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/teachers/me/class-members/class/${encodeURIComponent(classId)}/student/${encodeURIComponent(studentId)}`,
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}
export async function createCloudDocLesson(
  accessToken: string,
  input: CreateCloudDocInput,
  signal?: AbortSignal,
): Promise<CloudDocLesson> {
  const payload = await apiClient.request<unknown>({
    path: '/lessons/cloud-doc',
    method: 'POST',
    body: input,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toCloudDocLesson(isRecord(payload) ? payload : {}, 0)
}

export async function listCloudDocLessons(
  accessToken: string,
  classId: string,
  signal?: AbortSignal,
): Promise<CloudDocLesson[]> {
  const payload = await apiClient.request<unknown>({
    path: `/lessons/class/${encodeURIComponent(classId)}/cloud-docs`,
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const records = normalizeRecordArray(payload, ['data', 'items', 'lessons'])
  return records.map((item, index) => toCloudDocLesson(item, index))
}

export async function renameCloudDocLesson(
  accessToken: string,
  lessonId: string,
  title: string,
  signal?: AbortSignal,
): Promise<CloudDocLesson> {
  const payload = await apiClient.request<unknown>({
    path: `/lessons/${encodeURIComponent(lessonId)}/title`,
    method: 'PATCH',
    body: {
      title,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toCloudDocLesson(isRecord(payload) ? payload : {}, 0)
}

export async function deleteCloudDocLesson(accessToken: string, lessonId: string, signal?: AbortSignal): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/lessons/${encodeURIComponent(lessonId)}`,
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export async function getClassChatHistory(
  accessToken: string,
  classId: string,
  take?: number,
  signal?: AbortSignal,
): Promise<ClassChatMessage[]> {
  const payload = await apiClient.request<unknown>({
    path: `/classes/${encodeURIComponent(classId)}/chat-history`,
    method: 'GET',
    query: {
      take,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  const records = normalizeRecordArray(payload, ['data', 'items', 'messages'])
  return records.map((item, index) => toClassChatMessage(item, index))
}

export async function sendClassChatMessage(
  accessToken: string,
  classId: string,
  content: string,
  signal?: AbortSignal,
): Promise<ClassChatMessage> {
  const payload = await apiClient.request<unknown>({
    path: `/classes/${encodeURIComponent(classId)}/chat/messages`,
    method: 'POST',
    body: {
      content,
    },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })

  return toClassChatMessage(isRecord(payload) ? payload : {}, 0)
}

export async function deleteClassChatMessage(
  accessToken: string,
  classId: string,
  messageId: string,
  signal?: AbortSignal,
): Promise<unknown> {
  return apiClient.request<unknown>({
    path: `/classes/${encodeURIComponent(classId)}/chat/messages/${encodeURIComponent(messageId)}`,
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}

export function buildDownloadLink(path: string, query?: ApiQuery): string {
  return `${buildAbsoluteApiUrl(path)}${buildQueryString(query)}`
}

export function saveDownloadBlob(result: DownloadResult, fallbackName: string): string {
  const href = URL.createObjectURL(result.blob)
  const link = document.createElement('a')
  link.href = href
  link.download = result.filename || fallbackName
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(href)

  return link.download
}
