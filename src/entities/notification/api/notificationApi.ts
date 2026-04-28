import { apiClient } from '@shared/api'

import type {
  CreateNotificationDto,
  NotificationEntity,
  UpdateNotificationDto,
} from '../model/types'

export function listNotifications(signal?: AbortSignal) {
  return apiClient.request<NotificationEntity[]>({
    path: '/notifications',
    method: 'GET',
    signal,
  })
}

export function listUserNotifications(userId: string, signal?: AbortSignal) {
  return apiClient.request<NotificationEntity[]>({
    path: `/notifications/user/${encodeURIComponent(userId)}`,
    method: 'GET',
    signal,
  })
}

export function getNotification(id: string, signal?: AbortSignal) {
  return apiClient.request<NotificationEntity>({
    path: `/notifications/${encodeURIComponent(id)}`,
    method: 'GET',
    signal,
  })
}

export function createNotification(body: CreateNotificationDto, signal?: AbortSignal) {
  return apiClient.request<NotificationEntity>({
    path: '/notifications',
    method: 'POST',
    body,
    signal,
  })
}

export function updateNotification(id: string, body: UpdateNotificationDto, signal?: AbortSignal) {
  return apiClient.request<NotificationEntity>({
    path: `/notifications/${encodeURIComponent(id)}`,
    method: 'PATCH',
    body,
    signal,
  })
}

export function markNotificationRead(id: string, signal?: AbortSignal) {
  return apiClient.request<NotificationEntity>({
    path: `/notifications/${encodeURIComponent(id)}/read`,
    method: 'PATCH',
    signal,
  })
}

export function deleteNotification(id: string, signal?: AbortSignal) {
  return apiClient.request<unknown>({
    path: `/notifications/${encodeURIComponent(id)}`,
    method: 'DELETE',
    signal,
  })
}
