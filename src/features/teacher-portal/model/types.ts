export type ClassStatus = 'ACTIVE' | 'PENDING_DELETE'
export type ClassMemberStatus = 'ACTIVE' | 'DROPPED'
export type ClassType = 'PUBLIC' | 'PRIVATE'
export type ContentType = 'VIDEO' | 'DOCUMENT' | 'TEXT' | 'CLOUD_DOC'

export type RecordLike = Record<string, unknown>

export type TeacherProfileSnapshot = {
  id?: string
  email?: string
  role?: string
  status?: string
  isVerified?: boolean
  isActive?: boolean
  banReason?: string | null
  createdAt?: string
  updatedAt?: string
  profile: {
    id?: string
    fullName?: string
    phone?: string
    avatar?: string
    bio?: string
    identifyCardUrl?: string
    updatedAt?: string
  }
  kyc: {
    id?: string
    status?: string
    rejectionReason?: string | null
    createdAt?: string
    updatedAt?: string
  } | null
  raw: unknown
}

export type UpdateTeacherProfileInput = {
  fullName?: string
  phone?: string
  bio?: string
  avatarFile?: File | null
  identityCardFile?: File | null
  degreeFiles?: File[]
}

export type UpdateTeacherProfileResult = {
  profile: RecordLike | null
  kycApplication: RecordLike | null
  raw: unknown
}

export type TeacherRevenueByCourse = {
  courseId?: string
  courseTitle?: string
  studentCount?: number
  revenue?: number
}

export type TeacherRevenueSummary = {
  totalRevenue?: number
  totalCourses?: number
  totalStudents?: number
  totalOrders?: number
  revenueByCourse: TeacherRevenueByCourse[]
  raw: unknown
}

export type TeacherRevenueMonthlyItem = {
  month: number
  total: number
}

export type TeacherStudentProfile = {
  fullName?: string
  phone?: string
  avatar?: string
  bio?: string
}

export type TeacherStudentPurchaseCourse = {
  courseId?: string
  courseTitle?: string
  paidAmount?: number
  instructorRevenue?: number
  purchasedAt?: string
}

export type TeacherStudentListItem = {
  id: string
  email?: string
  isVerified?: boolean
  createdAt?: string
  profile: TeacherStudentProfile
  purchasedCoursesCount?: number
  totalSpent?: number
  purchasedCourses: TeacherStudentPurchaseCourse[]
  raw: RecordLike
}

export type TeacherStudentsListResult = {
  data: TeacherStudentListItem[]
  total: number
  skip: number
  take: number
  raw: unknown
}

export type TeacherStudentsOverviewStats = {
  totalStudents?: number
  totalOrders?: number
  totalRevenue?: number
  repeatStudents?: number
  raw: unknown
}

export type TeacherStudentPurchaseHistoryItem = {
  id?: string
  amount?: number
  instructorRevenue?: number
  paymentMethod?: string
  transactionRef?: string
  purchasedAt?: string
  course: {
    id?: string
    title?: string
    thumbnailUrl?: string
  }
}

export type TeacherStudentDetail = {
  id: string
  email?: string
  isVerified?: boolean
  createdAt?: string
  updatedAt?: string
  profile: TeacherStudentProfile
  metrics: {
    purchasedCoursesCount?: number
    totalSpent?: number
  }
  purchaseHistory: TeacherStudentPurchaseHistoryItem[]
  raw: unknown
}

export type DownloadResult = {
  blob: Blob
  filename?: string
  contentType?: string
}

export type TeacherSubject = {
  id: string
  name?: string
  description?: string
  raw: RecordLike
}

export type TeacherClass = {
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
  type?: ClassType
  status?: ClassStatus
  createdAt?: string
  deletedAt?: string | null
  subject?: {
    id?: string
    name?: string
  }
  studentCount?: number
  totalRevenue?: number
  raw: RecordLike
}

export type CreateTeacherClassInput = {
  title: string
  description?: string
  price?: number
  type?: ClassType
  maxStudents?: number
  subjectId?: string
  coverImageFile?: File | null
}

export type UpdateTeacherClassInput = Partial<CreateTeacherClassInput>

export type TeacherClassDashboardStats = {
  totalClasses?: number
  totalStudents?: number
  totalRevenue?: number
  averageRating?: number
  popularClass?: {
    id?: string
    title?: string
    studentCount?: number
  }
  raw: unknown
}

export type TeacherClassReviewDetailed = {
  id: string
  rating?: number
  content?: string
  createdAt?: string
  classInfo: {
    id?: string
    title?: string
  }
  student: {
    id?: string
    email?: string
    fullName?: string
    avatar?: string
  }
  raw: RecordLike
}

export type TrashCleanupResult = {
  deletedCount?: number
  message?: string
  raw: unknown
}

export type CreateClassMemberInput = {
  classId: string
  studentId: string
}

export type TeacherClassMember = {
  id: string
  classId?: string
  studentId?: string
  status?: ClassMemberStatus
  joinedAt?: string
  droppedAt?: string | null
  student: {
    id?: string
    email?: string
    isVerified?: boolean
    isActive?: boolean
    createdAt?: string
    fullName?: string
    avatar?: string
    phone?: string
  }
  raw: RecordLike
}

export type TeacherClassMembersResult = {
  classInfo: {
    id?: string
    title?: string
    status?: ClassStatus
  }
  total: number
  activeCount: number
  droppedCount: number
  data: TeacherClassMember[]
  raw: unknown
}

export type CreateCloudDocInput = {
  classId: string
  title: string
  url: string
}

export type CloudDocLesson = {
  id: string
  classId?: string
  title?: string
  url?: string
  contentType?: ContentType
  orderIndex?: number
  metadata?: {
    displayMode?: string
    fileType?: string
    originalUrl?: string
  }
  createdAt?: string
  updatedAt?: string
  raw: RecordLike
}

export type ClassChatSender = {
  id?: string
  email?: string
  fullName?: string
  avatar?: string
}

export type ClassChatMessage = {
  id: string
  classId?: string
  senderId?: string
  content?: string
  createdAt?: string
  sender?: ClassChatSender
  raw: RecordLike
}

export type AiAssistantModelsResult = {
  models: string[]
  raw: unknown
}

export type AiAssistantChatInput = {
  message: string
  file?: File | null
}

export type AiAssistantChatResult = {
  reply: string
  raw: unknown
}
