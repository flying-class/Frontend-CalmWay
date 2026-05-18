import styles from './CourseProgressCard.module.css'

import { BookOpen, CircleCheck, Hourglass, Lock } from 'lucide-react'

import { pickFirstNumber, pickFirstString } from '../../../shared/lib/pick'

export type CourseProgressCardProps = {
  classEntity?: unknown
  subject?: unknown
  onContinue?: (index: number) => void
  courses?: CourseViewItem[]
}

type CourseViewItem = {
  title: string
  meta: string
  progress: number
  image?: string
}

function extractCourses(classEntity: unknown, subject: unknown): CourseViewItem[] {
  const subjectName = pickFirstString(subject, ['name', 'title', 'subjectName'])
  const className = pickFirstString(classEntity, ['name', 'className', 'title', 'code'])

  if (classEntity && typeof classEntity === 'object') {
    const record = classEntity as Record<string, unknown>
    const candidateKeys = ['activeCourses', 'courses', 'subjects', 'lessons', 'modules']

    for (const key of candidateKeys) {
      const value = record[key]
      if (!Array.isArray(value) || value.length === 0) continue

      const mapped = value
        .map((item, index): CourseViewItem => {
          if (typeof item === 'string') {
            return {
              title: item,
              meta: className ? `Lớp: ${className}` : 'Đang học',
              progress: [75, 40, 0][index] ?? 0,
            }
          }

          if (item && typeof item === 'object') {
            const obj = item as Record<string, unknown>
            const title =
              pickFirstString(obj, ['name', 'title', 'subjectName', 'lessonName', 'courseName']) ??
              `Khóa học ${index + 1}`
            const progress =
              pickFirstNumber(obj, ['progress', 'completion', 'percent', 'percentage']) ??
              ([75, 40, 0][index] ?? 0)
            const meta =
              pickFirstString(obj, ['meta', 'description', 'lastLesson', 'lastActivity']) ??
              (className ? `Lớp: ${className}` : 'Đang học')

            return { title, meta, progress: Math.max(0, Math.min(100, progress)) }
          }

          return {
            title: `Khóa học ${index + 1}`,
            meta: className ? `Lớp: ${className}` : 'Đang học',
            progress: [75, 40, 0][index] ?? 0,
          }
        })

      if (mapped.length > 0) return mapped
    }
  }

  return [
    {
      title: subjectName ?? className ?? 'Chưa có khóa học',
      meta: className ? `Lớp: ${className}` : 'Không có dữ liệu lớp',
      progress: 0,
    },
  ]
}

export function CourseProgressCard({ classEntity, subject, onContinue, courses: incomingCourses }: CourseProgressCardProps) {
  const courses = incomingCourses && incomingCourses.length > 0
    ? incomingCourses
    : extractCourses(classEntity, subject)

  const getStatusIcon = (progress: number) => {
    if (progress >= 70) return <CircleCheck className={styles.statusIconDark} />
    if (progress > 0) return <Hourglass className={styles.statusIconDark} />
    return <Lock className={styles.statusIconLock} />
  }

  return (
    <section className={styles.container}>
      <div className={styles.headerContainer}>
        <div className={styles.headerText}>Các khóa học đang hoạt động</div>
        <div className={styles.headerLine} />
      </div>

      <div className={styles.rowsWrapper}>
        {courses.map((course, index) => (
          <div className={styles.row} key={`${course.title}-${index}`}>
            <img className={styles.image} src={course.image ?? '/vite.svg'} alt="course" loading="lazy" />
            <div className={styles.courseTitle}>{course.title}</div>
            {getStatusIcon(course.progress)}
            <div className={styles.slider}>
              <div className={styles.track}>
                <div className={styles.active} style={{ width: `${(435 * course.progress) / 100}px` }} />
              </div>
            </div>
            <div className={styles.metaText}>{course.meta}</div>
            <button className={styles.cta} type="button" onClick={() => onContinue?.(index)}>
              <BookOpen className={styles.buttonIcon} />
              <div className={styles.ctaText}>Tiếp tục học</div>
            </button>
            {index < courses.length - 1 ? <div className={styles.rowLine} /> : null}
          </div>
        ))}
      </div>
    </section>
  )
}
