import styles from './DashboardPage.module.css'

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getHealth } from '../../../shared/api'
import { getUser, updateUser } from '../../../entities/user'
import { getClass } from '../../../entities/class'
import { getSubject } from '../../../entities/subject'
import { demoIds } from '../../../shared/constants/demoIds'

import { DashboardHeader } from '../../../widgets/header/ui/DashboardHeader'
import { DashboardFooter } from '../../../widgets/footer/ui/DashboardFooter'
import { Sidebar } from '../../../widgets/sidebar/ui/Sidebar'
import { StatsCard } from '../../../widgets/stats-card/ui/StatsCard'
import { CourseProgressCard } from '../../../widgets/course-progress-card/ui/CourseProgressCard'
import { NotificationList } from '../../../widgets/notification-list/ui/NotificationList'
import { RequiredActions } from '../../../widgets/required-actions/ui/RequiredActions'
import { ProfileSummaryCard } from '../../../widgets/profile-summary-card/ui/ProfileSummaryCard'

import { pickFirstString } from '../../../shared/lib/pick'

export function DashboardPage() {
  const navigate = useNavigate()
  const [student, setStudent] = useState<unknown>(null)
  const [classEntity, setClassEntity] = useState<unknown>(null)
  const [subject, setSubject] = useState<unknown>(null)
  const [studentError, setStudentError] = useState<string | null>(null)

  const isLoadingStudent = student === null && studentError === null

  const avatarUrl = pickFirstString(student, ['avatarUrl', 'avatar', 'photoUrl', 'imageUrl', 'url'])

  useEffect(() => {
    const controller = new AbortController()

    console.info('DashboardPage mounted: calling /health')

    getHealth(controller.signal)
      .then((data) => {
        console.log('API /health OK:', data)
      })
      .catch((error) => {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('API /health FAILED:', error)
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal

    console.info('DashboardPage: fetching user/class/subject', { studentId: demoIds.studentAId })

    const readNestedId = (obj: unknown, key: string): string | undefined => {
      if (!obj || typeof obj !== 'object') return undefined
      const parent = obj as Record<string, unknown>
      const nested = parent[key]
      if (!nested || typeof nested !== 'object') return undefined
      return pickFirstString(nested, ['id', '_id'])
    }

    const fetchDashboardData = async () => {
      try {
        const user = await getUser(demoIds.studentAId, signal)
        setStudent(user)

        const classId =
          pickFirstString(user, ['classId', 'class_id', 'classID']) ??
          readNestedId(user, 'class') ??
          demoIds.classId

        const cls = await getClass(classId, signal)
        setClassEntity(cls)

        const subjectId =
          pickFirstString(cls, ['subjectId', 'subject_id']) ??
          readNestedId(cls, 'subject') ??
          pickFirstString(user, ['subjectId', 'subject_id']) ??
          demoIds.subjectId

        const subj = await getSubject(subjectId, signal)
        setSubject(subj)
        setStudentError(null)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('Dashboard data fetch FAILED:', error)
        setStudentError('Không tải được dữ liệu từ server')
      }
    }

    fetchDashboardData()

    return () => controller.abort()
  }, [])

  const handleSearch = () => {
    console.log('Search clicked')
  }

  const handleBell = () => {
    console.log('Notifications clicked')
  }

  const handleEditProfile = async () => {
    const id =
      pickFirstString(student, ['id', 'userId', '_id', 'studentId']) ??
      demoIds.studentAId
    const currentName = pickFirstString(student, ['name', 'fullName', 'displayName', 'username']) ?? ''
    const nextName = window.prompt('Nhập tên mới', currentName)?.trim()
    if (!nextName) return
    if (nextName === currentName) return

    const record = student && typeof student === 'object'
      ? (student as Record<string, unknown>)
      : null

    const preferredKeys = ['fullName', 'name', 'displayName', 'username']
    const existingKey = preferredKeys.find((key) => !!record && key in record)
    const patchKey = existingKey ?? 'fullName'
    const patch = { [patchKey]: nextName }

    try {
      await updateUser(id, patch)
      setStudent((prev: unknown) => {
        if (!prev || typeof prev !== 'object') return { id, ...patch }
        return { ...(prev as Record<string, unknown>), ...patch }
      })
      const fresh = await getUser(id)
      setStudent(fresh)
      setStudentError(null)
      console.info('Edit profile success with payload:', patch)
    } catch (error) {
      console.error('Edit profile FAILED:', error)
    }
  }

  const handleContinueCourse = (index: number) => {
    console.log('Continue course clicked', { index, studentId: demoIds.studentAId })
  }

  const handleRequiredAction = (index: number) => {
    console.log('Required action clicked', { index, studentId: demoIds.studentAId })
  }

  const handleLogout = () => {
    console.log('Logout clicked', { studentId: demoIds.studentAId })
    navigate('/login')
  }

  return (
    <div className={styles.container}>
      <Sidebar onLogout={handleLogout} onSettings={() => console.log('Settings clicked')} />
      <DashboardHeader onSearch={handleSearch} onBell={handleBell} avatarUrl={avatarUrl} />

      <main className={styles.main}>
        <h1 className={styles.pageTitle}>Bảng điều khiển của tôi</h1>

        <ProfileSummaryCard
          student={student}
          classEntity={classEntity}
          onEdit={handleEditProfile}
          isLoading={isLoadingStudent}
          error={studentError}
        />
        <StatsCard className={styles.hoursCard} title="Tổng số giờ học" value="120 giờ" />
        <StatsCard
          className={styles.completedCard}
          title="Bài học đã hoàn thành"
          value="45"
          valueClassName={styles.completedValue}
          titleClassName={styles.completedLabel}
        />
        <StatsCard
          className={styles.avgCard}
          title="Điểm trung bình"
          value="8.5/10"
          valueClassName={styles.avgValue}
          titleClassName={styles.avgLabel}
        />

        <CourseProgressCard
          classEntity={classEntity}
          subject={subject}
          onContinue={handleContinueCourse}
        />
        <NotificationList />
        <RequiredActions onAction={handleRequiredAction} />
      </main>

      <DashboardFooter />
    </div>
  )
}

export default DashboardPage
