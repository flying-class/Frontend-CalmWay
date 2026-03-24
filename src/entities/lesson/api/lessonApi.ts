import { apiClient } from '../../../shared/api'
import type { CreateLessonDto, Lesson, UpdateLessonDto } from '../model/types'

export function listLessons(signal?: AbortSignal) {
  return apiClient.request<Lesson[]>({
    path: '/lessons',
    method: 'GET',
    signal,
  })
}

export function getLesson(id: string, signal?: AbortSignal) {
  return apiClient.request<Lesson>({
    path: `/lessons/${encodeURIComponent(id)}`,
    method: 'GET',
    signal,
  })
}

export function createLesson(body: CreateLessonDto, signal?: AbortSignal) {
  return apiClient.request<Lesson>({
    path: '/lessons',
    method: 'POST',
    body,
    signal,
  })
}

export function updateLesson(id: string, body: UpdateLessonDto, signal?: AbortSignal) {
  return apiClient.request<Lesson>({
    path: `/lessons/${encodeURIComponent(id)}`,
    method: 'PATCH',
    body,
    signal,
  })
}

export function deleteLesson(id: string, signal?: AbortSignal) {
  return apiClient.request<unknown>({
    path: `/lessons/${encodeURIComponent(id)}`,
    method: 'DELETE',
    signal,
  })
}
