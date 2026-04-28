import styles from './ProfileSummaryCard.module.css'

import { Pencil } from 'lucide-react'

import { pickFirstString } from '../../../shared/lib/pick'

export type ProfileSummaryCardProps = {
  student?: unknown
  classEntity?: unknown
  onEdit?: () => void
  isLoading?: boolean
  error?: string | null
}

function pickNameFromStudent(student: unknown): string | undefined {
  const direct = pickFirstString(student, [
    'name',
    'fullName',
    'full_name',
    'displayName',
    'display_name',
    'username',
    'userName',
  ])
  if (direct) return direct

  if (student && typeof student === 'object') {
    const record = student as Record<string, unknown>

    const first = pickFirstString(record, ['firstName', 'first_name', 'givenName'])
    const last = pickFirstString(record, ['lastName', 'last_name', 'familyName'])
    if (first && last) return `${first} ${last}`
    if (first) return first
    if (last) return last

    const nestedUser = record.user
    const nestedProfile = record.profile

    const nestedName = pickFirstString(nestedUser, [
      'name',
      'fullName',
      'full_name',
      'displayName',
      'username',
    ]) ?? pickFirstString(nestedProfile, [
      'name',
      'fullName',
      'full_name',
      'displayName',
      'username',
    ])

    if (nestedName) return nestedName
  }

  return undefined
}

export function ProfileSummaryCard({
  student,
  onEdit,
  isLoading,
  error,
}: ProfileSummaryCardProps) {
  const resolvedName = pickNameFromStudent(student)
  const name =
    resolvedName ??
    (isLoading ? 'Đang tải...' : undefined) ??
    (error ? 'Không tải được dữ liệu' : undefined) ??
    'Chưa có tên'
  const email = pickFirstString(student, ['email', 'mail']) ?? '-'

  return (
    <section className={styles.container}>
      <div className={styles.title}>Tóm tắt hồ sơ</div>

      <button className={styles.editButton} type="button" aria-label="Chỉnh sửa" onClick={onEdit}>
        <Pencil className={styles.pencilIcon} />
      </button>

      <img className={styles.image} src="/vite.svg" alt="Avatar" loading="lazy" />

      <div className={styles.name}>{name}</div>
      <div className={styles.email}>Email: {email}</div>
    </section>
  )
}
