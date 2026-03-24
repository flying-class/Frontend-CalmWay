export type ClassId = string

export type ClassEntity = {
  id: ClassId
  [key: string]: unknown
}

export type CreateClassDto = Omit<ClassEntity, 'id'> & {
  id?: never
}

export type UpdateClassDto = Partial<Omit<ClassEntity, 'id'>>
