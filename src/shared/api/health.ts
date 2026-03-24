import { apiClient } from './http'

export type HealthResponse = unknown

export function getHealth(signal?: AbortSignal) {
  return apiClient.request<HealthResponse>({
    path: '/health',
    method: 'GET',
    signal,
  })
}
