import { apiClient } from '../../../shared/api'
import type { CreateSubjectDto, Subject, UpdateSubjectDto } from '../model/types'

export function listSubjects(signal?: AbortSignal) {
  return apiClient.request<Subject[]>({
    path: '/subjects',
    method: 'GET',
    signal,
  })
}

export function getSubject(id: string, signal?: AbortSignal) {
  return apiClient.request<Subject>({
    path: `/subjects/${encodeURIComponent(id)}`,
    method: 'GET',
    signal,
  })
}

export function createSubject(body: CreateSubjectDto, signal?: AbortSignal) {
  return apiClient.request<Subject>({
    path: '/subjects',
    method: 'POST',
    body,
    signal,
  })
}

export function updateSubject(id: string, body: UpdateSubjectDto, signal?: AbortSignal) {
  return apiClient.request<Subject>({
    path: `/subjects/${encodeURIComponent(id)}`,
    method: 'PATCH',
    body,
    signal,
  })
}

export function deleteSubject(id: string, signal?: AbortSignal) {
  return apiClient.request<unknown>({
    path: `/subjects/${encodeURIComponent(id)}`,
    method: 'DELETE',
    signal,
  })
}
