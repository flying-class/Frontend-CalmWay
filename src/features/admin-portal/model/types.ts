export type Role = 'STUDENT' | 'ADMIN' | 'LECTURER'
export type UserStatus = 'ACTIVE' | 'BANNED'

export type AdminUserRole = Role
export type AdminUserStatus = UserStatus

export type KycStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export type CourseStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'
export type PayoutStatus = 'PENDING' | 'COMPLETED' | 'REJECTED'
export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED'
export type DataType = 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON'

export type PaginationParams = {
  page?: number
  limit?: number
}

export type PaginationMeta = {
  page?: number
  limit?: number
  total?: number
  lastPage?: number
}

export type ListAdminUsersParams = PaginationParams & {
  role?: AdminUserRole
}

export type ListAdminKycParams = PaginationParams & {
  status?: KycStatus
}

export type ListAdminTransactionsParams = PaginationParams & {
  q?: string
  status?: TransactionStatus
  startDate?: string
  endDate?: string
}

export type AdminDashboardStats = Record<string, unknown>

export type AdminUser = {
  id: string
  fullName?: string
  email?: string
  role?: string
  status?: string
  isActive?: boolean
  createdAt?: string
  raw: Record<string, unknown>
}

export type AdminTransaction = {
  id: string
  transactionRef?: string
  amount?: number
  platformFee?: number
  instructorRevenue?: number
  status?: string
  paymentMethod?: string
  createdAt?: string
  course?: {
    id?: string
    title?: string
  }
  teacher?: {
    id?: string
    email?: string
    fullName?: string
  }
  student?: {
    id?: string
    email?: string
    fullName?: string
  }
  raw: Record<string, unknown>
}

export type AdminKycReviewStatus = 'APPROVED' | 'REJECTED'

export type AdminKycRequest = {
  id: string
  userId?: string
  teacherId?: string
  teacherName?: string
  teacherEmail?: string
  status?: string
  documentType?: string
  secureImageUrl?: string
  secureIdentityCardUrl?: string
  documentUrl?: string
  identityCardKey?: string
  identityCardUrl?: string
  supportingDocumentUrls: string[]
  secureSupportingDocumentUrls: string[]
  certificateKeys: string[]
  certificateUrls: string[]
  rejectionReason?: string | null
  reviewedBy?: string | null
  reviewedAt?: string | null
  submittedAt?: string
  createdAt?: string
  raw: Record<string, unknown>
}

export type AdminKycStats = {
  summary?: {
    total?: number
    pending?: number
    approved?: number
    rejected?: number
    approvalRate?: number
  }
  chartData?: {
    labels?: string[]
    datasets?: number[]
  }
  raw: unknown
}

export type AdminFinanceDashboard = {
  kpis?: {
    totalGrossRevenue?: number
    netPlatformProfit?: number
    instructorEarnings?: number
    totalOrders?: number
    totalPayoutsCompleted?: number
    platformLiability?: number
  }
  chartData: Array<{ date: string; revenue?: number; profit?: number }>
  raw: unknown
}

export type AdminSystemSetting = {
  key: string
  value: string
  dataType?: DataType
  name?: string
  description?: string
  updatedBy?: string | null
  updatedAt?: string
  raw: Record<string, unknown>
}

export type AdminClassStatus = 'ACTIVE' | 'PAUSED' | 'PENDING_DELETE'

export type AdminClassDetail = {
  id: string
  teacherId?: string
  subjectId?: string
  title?: string
  description?: string
  price?: number
  coverImage?: string
  classCode?: string
  invitationToken?: string
  maxStudents?: number
  type?: string
  status?: AdminClassStatus | string
  createdAt?: string
  deletedAt?: string | null
  subject?: {
    id?: string
    name?: string
  }
  studentCount?: number
  totalRevenue?: number
  raw: Record<string, unknown>
}

export type ListAdminClassesParams = PaginationParams & {
  q?: string
  status?: AdminClassStatus
}

export type AdminListResult<T> = {
  items: T[]
  meta?: PaginationMeta
  raw: unknown
}

export type LookupMomoTransactionInput = {
  transactionId: string
}

export type ReviewAdminKycRequestInput = {
  status: AdminKycReviewStatus
  rejectionReason?: string | null
}

export type UpdateAdminUserStatusInput = {
  isActive: boolean
  reason?: string
}

export type ReviewAdminPayoutInput =
  | {
      status: 'COMPLETED'
      transactionRef: string
    }
  | {
      status: 'REJECTED'
      reason: string
    }

export type ReviewAdminCourseInput = {
  status: 'APPROVED' | 'REJECTED'
  reason?: string
}

export type UpdateAdminSettingInput = {
  value: string
}


