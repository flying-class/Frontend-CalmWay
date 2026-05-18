import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  getTeacherClassesDashboardStats,
  getTeacherRevenueSummary,
  getTeacherStudentsOverviewStats,
  listTeacherClasses,
  type TeacherClass,
} from '@features/teacher-portal'
import { useAuth } from '@features/auth'
import { Button } from '@shared/ui/Button'

import styles from './TeacherPortal.module.css'
import { formatCurrency, getErrorMessage, isAbortError } from './utils'

export function TeacherOverviewPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [revenue, setRevenue] = useState<Awaited<ReturnType<typeof getTeacherRevenueSummary>> | null>(null)
  const [studentsStats, setStudentsStats] = useState<Awaited<ReturnType<typeof getTeacherStudentsOverviewStats>> | null>(null)
  const [classesStats, setClassesStats] = useState<Awaited<ReturnType<typeof getTeacherClassesDashboardStats>> | null>(null)
  const [classes, setClasses] = useState<TeacherClass[]>([])

  const loadData = useCallback(async () => {
    if (!accessToken) return

    setIsLoading(true)
    try {
      const [revenueResult, studentsResult, classesResult, classesList] = await Promise.all([
        getTeacherRevenueSummary(accessToken),
        getTeacherStudentsOverviewStats(accessToken),
        getTeacherClassesDashboardStats(accessToken),
        listTeacherClasses(accessToken),
      ])

      setRevenue(revenueResult)
      setStudentsStats(studentsResult)
      setClassesStats(classesResult)
      setClasses(classesList)
      setError(null)
    } catch (errorValue) {
      if (isAbortError(errorValue)) return
      setError(getErrorMessage(errorValue, 'Không thể tải dữ liệu tổng quan'))
    } finally {
      setIsLoading(false)
    }
  }, [accessToken])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const cards = useMemo(
    () => [
      { label: 'Tổng doanh thu', value: formatCurrency(revenue?.totalRevenue) },
      { label: 'Tổng lớp học', value: (classesStats?.totalClasses ?? classes.length).toLocaleString('vi-VN') },
      { label: 'Tổng học viên', value: (studentsStats?.totalStudents ?? classesStats?.totalStudents ?? 0).toLocaleString('vi-VN') },
      { label: 'Điểm đánh giá TB', value: classesStats?.averageRating?.toFixed(1) ?? '-' },
    ],
    [classes.length, classesStats, revenue?.totalRevenue, studentsStats?.totalStudents],
  )

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.pageTitle}>Tổng quan giảng dạy</h2>
          <p className={styles.pageNote}>Theo dõi nhanh hiệu suất lớp học, doanh thu và học viên.</p>
        </div>
        <div className={styles.inlineActions}>
          <Button variant="secondary" onClick={() => { void loadData() }} disabled={isLoading}>
            {isLoading ? 'Đang tải...' : 'Làm mới'}
          </Button>
        </div>
      </div>

      {error ? <p className={styles.statusError}>{error}</p> : null}

      <div className={styles.statsGrid}>
        {cards.map((card) => (
          <article key={card.label} className={styles.card}>
            <h3 className={styles.cardTitle}>{card.label}</h3>
            <p className={styles.cardValue}>{card.value}</p>
          </article>
        ))}
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Tên lớp</th>
              <th>Loại</th>
              <th>Trạng thái</th>
              <th>Số học viên</th>
              <th>Doanh thu</th>
            </tr>
          </thead>
          <tbody>
            {classes.length ? classes.slice(0, 8).map((item) => (
              <tr key={item.id}>
                <td>{item.title ?? item.classCode ?? item.id}</td>
                <td>{item.type ?? '-'}</td>
                <td>{item.status ?? '-'}</td>
                <td>{(item.studentCount ?? 0).toLocaleString('vi-VN')}</td>
                <td>{formatCurrency(item.totalRevenue)}</td>
              </tr>
            )) : (
              <tr>
                <td colSpan={5} className={styles.emptyCell}>Chưa có dữ liệu lớp học.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
