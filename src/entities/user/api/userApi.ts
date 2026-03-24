import { apiClient } from '../../../shared/api'
import type { CreateUserDto, UpdateUserDto, User } from '../model/types'

export function getUser(id: string, signal?: AbortSignal) {
	return apiClient.request<User>({
		path: `/users/${encodeURIComponent(id)}`,
		method: 'GET',
		signal,
	})
}

export function createUser(body: CreateUserDto, signal?: AbortSignal) {
	return apiClient.request<User>({
		path: '/users',
		method: 'POST',
		body,
		signal,
	})
}

export function updateUser(id: string, body: UpdateUserDto, signal?: AbortSignal) {
	return apiClient.request<User>({
		path: `/users/${encodeURIComponent(id)}`,
		method: 'PATCH',
		body,
		signal,
	})
}

export function deleteUser(id: string, signal?: AbortSignal) {
	return apiClient.request<unknown>({
		path: `/users/${encodeURIComponent(id)}`,
		method: 'DELETE',
		signal,
	})
}
