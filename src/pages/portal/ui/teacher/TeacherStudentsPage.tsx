import { useCallback, useEffect, useState } from 'react'

import {
  exportTeacherStudentsAll,
  exportTeacherStudentsByCourse,
  getTeacherStudentDetail,
  listTeacherStudents,
  saveDownloadBlob,
  type TeacherStudentDetail,
  type TeacherStudentsListResult,
} from '@features/teacher-portal'
import { useAuth } from '@features/auth'
import { Button } from '@shared/ui/Button'

import styles from './TeacherPortal.module.css'
import { formatCurrency, getErrorMessage, isAbortError } from './utils'

export function TeacherStudentsPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [query, setQuery] = useState('')
  const [courseId, setCourseId] = useState('')
  const [result, setResult] = useState<TeacherStudentsListResult | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [detail, setDetail] = useState<TeacherStudentDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadStudents = useCallback(async () => {
    if (!accessToken) return

    setIsLoading(true)
    try {
      const payload = await listTeacherStudents(accessToken, {
        skip: 0,
        take: 20,
        query,
      })

      setResult(payload)
      const firstId = payload.data[0]?.id
      if (!selectedStudentId && firstId) {
        setSelectedStudentId(firstId)
      }
      setError(null)
    } catch (errorValue) {
      if (isAbortError(errorValue)) return
      setError(getErrorMessage(errorValue, 'Không thể tải danh sách học viên'))
    } finally {
      setIsLoading(false)
    }
  }, [accessToken, query, selectedStudentId])

  const loadDetail = useCallback(async () => {
    if (!accessToken || !selectedStudentId) {
      setDetail(null)
      return
    }

    setIsLoadingDetail(true)
    try {
      const payload = await getTeacherStudentDetail(accessToken, selectedStudentId)
      setDetail(payload)
      setError(null)
    } catch (errorValue) {
      if (isAbortError(errorValue)) return
      setError(getErrorMessage(errorValue, 'Không thể tải chi tiết học viên'))
    } finally {
      setIsLoadingDetail(false)
    }
  }, [accessToken, selectedStudentId])

  useEffect(() => {
    void loadStudents()
  }, [loadStudents])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const handleExportAll = async () => {
    if (!accessToken) return

    try {
      const payload = await exportTeacherStudentsAll(accessToken)
      const fileName = saveDownloadBlob(payload, 'teacher-students-all.csv')
      setSuccess(`Đã tải file ${fileName}`)
      setError(null)
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể export danh sách học viên'))
    }
  }

  const handleExportByCourse = async () => {
    if (!accessToken) return

    if (!courseId.trim()) {
      setError('Vui lòng nhập mã khóa học trước khi export.')
      return
    }

    try {
      const payload = await exportTeacherStudentsByCourse(accessToken, courseId.trim())
      const fileName = saveDownloadBlob(payload, `teacher-students-course-${courseId.trim()}.csv`)
      setSuccess(`Đã tải file ${fileName}`)
      setError(null)
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể export theo khóa học'))
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.pageTitle}>Quản lý học viên</h2>
          <p className={styles.pageNote}>Tra cứu học viên, xem thông tin chi tiết và export dữ liệu.</p>
        </div>
        <div className={styles.inlineActions}>
          <Button variant="secondary" onClick={() => { void loadStudents() }} disabled={isLoading}>
            {isLoading ? 'Đang tải...' : 'Làm mới'}
          </Button>
          <Button variant="secondary" onClick={handleExportAll}>Export tất cả</Button>
        </div>
      </div>

      <div className={styles.grid2}>
        <label>
          Từ khóa tìm kiếm
          <input
            className={styles.input}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tên hoặc email"
          />
        </label>
        <div className={styles.inlineActions}>
          <label className={styles.fullWidth}>
            Mã khóa học để export
            <input
              className={styles.input}
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              placeholder="course-id"
            />
          </label>
          <Button variant="secondary" onClick={handleExportByCourse}>Export theo khóa</Button>
        </div>
      </div>

      {error ? <p className={styles.statusError}>{error}</p> : null}
      {success ? <p className={styles.statusSuccess}>{success}</p> : null}

      <div className={styles.grid2}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Email</th>
                <th>Họ tên</th>
                <th>Số khóa</th>
                <th>Tổng chi</th>
              </tr>
            </thead>
            <tbody>
              {result?.data.length ? result.data.map((item) => (
                <tr
                  key={item.id}
                  className={selectedStudentId === item.id ? styles.tableActiveRow : ''}
                  onClick={() => setSelectedStudentId(item.id)}
                >
                  <td>{item.email ?? '-'}</td>
                  <td>{item.profile.fullName ?? '-'}</td>
                  <td>{item.purchasedCoursesCount ?? 0}</td>
                  <td>{formatCurrency(item.totalSpent)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className={styles.emptyCell}>Không có học viên phù hợp.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <article className={styles.card}>
          <h3 className={styles.cardTitle}>Chi tiết học viên</h3>
          {isLoadingDetail ? <p className={styles.emptyText}>Đang tải chi tiết...</p> : null}
          {!isLoadingDetail && detail ? (
            <div className={styles.newsBody}>
              <div><strong>ID:</strong> {detail.id}</div>
              <div><strong>Email:</strong> {detail.email ?? '-'}</div>
              <div><strong>Họ tên:</strong> {detail.profile.fullName ?? '-'}</div>
              <div><strong>SĐT:</strong> {detail.profile.phone ?? '-'}</div>
              <div><strong>Số khóa mua:</strong> {detail.metrics.purchasedCoursesCount ?? 0}</div>
              <div><strong>Tổng chi:</strong> {formatCurrency(detail.metrics.totalSpent)}</div>
            </div>
          ) : null}
          {!isLoadingDetail && !detail ? <p className={styles.emptyText}>Chọn học viên để xem chi tiết.</p> : null}
        </article>
      </div>
    </section>
  )
}
