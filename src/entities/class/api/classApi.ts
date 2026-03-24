import { apiClient } from '../../../shared/api'
import type { ClassEntity, CreateClassDto, UpdateClassDto } from '../model/types'

export function listClasses(signal?: AbortSignal) {
  return apiClient.request<ClassEntity[]>({
    path: '/classes',
    method: 'GET',
    signal,
  })
}

export function getClass(id: string, signal?: AbortSignal) {
  return apiClient.request<ClassEntity>({
    path: `/classes/${encodeURIComponent(id)}`,
    method: 'GET',
    signal,
  })
}

export function createClass(body: CreateClassDto, signal?: AbortSignal) {
  return apiClient.request<ClassEntity>({
    path: '/classes',
    method: 'POST',
    body,
    signal,
  })
}

export function updateClass(id: string, body: UpdateClassDto, signal?: AbortSignal) {
  return apiClient.request<ClassEntity>({
    path: `/classes/${encodeURIComponent(id)}`,
    method: 'PATCH',
    body,
    signal,
  })
}

export function deleteClass(id: string, signal?: AbortSignal) {
  return apiClient.request<unknown>({
    path: `/classes/${encodeURIComponent(id)}`,
    method: 'DELETE',
    signal,
  })
}
