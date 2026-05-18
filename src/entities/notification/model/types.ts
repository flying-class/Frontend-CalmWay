export type NotificationId = string

export type NotificationEntity = {
  id: NotificationId
  userId?: string
  title?: string
  message?: string
  type?: string
  isRead?: boolean
  metadata?: Record<string, unknown>
  createdAt?: string
  updatedAt?: string
  [key: string]: unknown
}

export type CreateNotificationDto = {
  userId: string
  title: string
  message: string
  type?: string
  isRead?: boolean
  metadata?: Record<string, unknown>
}

export type UpdateNotificationDto = {
  title?: string
  message?: string
  type?: string
  isRead?: boolean
  metadata?: Record<string, unknown>
}
