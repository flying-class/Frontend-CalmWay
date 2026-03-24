export type SubjectId = string

export type Subject = {
  id: SubjectId
  [key: string]: unknown
}

export type CreateSubjectDto = Omit<Subject, 'id'> & {
  id?: never
}

export type UpdateSubjectDto = Partial<Omit<Subject, 'id'>>
