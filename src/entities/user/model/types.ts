export type UserId = string

export type User = {
	id: UserId
	// Backend fields may vary; keep extra properties without breaking typing.
	[key: string]: unknown
}

export type CreateUserDto = Omit<User, 'id'> & {
	id?: never
}

export type UpdateUserDto = Partial<Omit<User, 'id'>>
