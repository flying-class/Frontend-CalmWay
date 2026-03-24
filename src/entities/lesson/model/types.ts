export type LessonId = string

export type Lesson = {
  id: LessonId
  [key: string]: unknown
}

export type CreateLessonDto = Omit<Lesson, 'id'> & {
  id?: never
}

export type UpdateLessonDto = Partial<Omit<Lesson, 'id'>>
