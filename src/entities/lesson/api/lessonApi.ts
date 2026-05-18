import { apiClient } from '../../../shared/api'
import { HttpError } from '../../../shared/api'
import type { CreateLessonDto, Lesson, UpdateLessonDto } from '../model/types'

function readBackendErrorMessage(error: unknown): string | undefined {
  if (!(error instanceof HttpError)) return undefined

  const body = error.body
  if (!body || typeof body !== 'object') return undefined

  const message = (body as Record<string, unknown>).message
  if (typeof message === 'string') return message
  if (Array.isArray(message)) {
    const first = message.find((item) => typeof item === 'string')
    return typeof first === 'string' ? first : undefined
  }

  return undefined
}

function normalizeLessonWriteError(error: unknown): unknown {
  const message = readBackendErrorMessage(error)?.toLowerCase() ?? ''
  const isInvalidVideoLink =
    message.includes('invalid') && (message.includes('youtube') || message.includes('video') || message.includes('url') || message.includes('link'))

  if (isInvalidVideoLink) {
    return new Error('Liên kết YouTube không hợp lệ. Vui lòng dùng đúng URL video hoặc URL embed.')
  }

  return error
}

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
  return apiClient
    .request<Lesson>({
      path: '/lessons',
      method: 'POST',
      body,
      signal,
    })
    .catch((error) => {
      throw normalizeLessonWriteError(error)
    })
}

export function updateLesson(id: string, body: UpdateLessonDto, signal?: AbortSignal) {
  return apiClient
    .request<Lesson>({
      path: `/lessons/${encodeURIComponent(id)}`,
      method: 'PATCH',
      body,
      signal,
    })
    .catch((error) => {
      throw normalizeLessonWriteError(error)
    })
}

export function deleteLesson(id: string, signal?: AbortSignal) {
  return apiClient.request<unknown>({
    path: `/lessons/${encodeURIComponent(id)}`,
    method: 'DELETE',
    signal,
  })
}
