import { apiClient } from './http'

export type HealthResponse = unknown

export function getHealthLiveness(signal?: AbortSignal, timeoutMs?: number) {
  return apiClient.request<HealthResponse>({
    path: '/health/liveness',
    method: 'GET',
    signal,
    timeoutMs,
  })
}

export function getHealthReadiness(signal?: AbortSignal, timeoutMs?: number) {
  return apiClient.request<HealthResponse>({
    path: '/health/readiness',
    method: 'GET',
    signal,
    timeoutMs,
  })
}

// Backward-compatible helper used by legacy dashboard widgets.
export function getHealth(signal?: AbortSignal) {
  return getHealthLiveness(signal)
}
