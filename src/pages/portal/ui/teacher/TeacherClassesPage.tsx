import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'

import {
  cleanupTeacherClassesTrash,
  createTeacherClass,
  deleteTeacherClass,
  exportTeacherClassMembersCsv,
  exportTeacherClassesAll,
  getTeacherClassReviewsDetailed,
  getTeacherClassSubjects,
  listTeacherClasses,
  listTeacherClassesTrash,
  restoreTeacherClass,
  saveDownloadBlob,
  type TeacherClass,
  type TeacherClassReviewDetailed,
} from '@features/teacher-portal'
import { useAuth } from '@features/auth'
import { Button } from '@shared/ui/Button'

import styles from './TeacherPortal.module.css'
import { formatCurrency, formatDateTime, getErrorMessage, isAbortError, parseOptionalNumber } from './utils'

export function TeacherClassesPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [maxStudents, setMaxStudents] = useState('')
  const [type, setType] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')
  const [subjectId, setSubjectId] = useState('')
  const [classes, setClasses] = useState<TeacherClass[]>([])
  const [trashClasses, setTrashClasses] = useState<TeacherClass[]>([])
  const [subjects, setSubjects] = useState<Awaited<ReturnType<typeof getTeacherClassSubjects>>>([])
  const [reviews, setReviews] = useState<TeacherClassReviewDetailed[]>([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!accessToken) return

    setIsLoading(true)
    try {
      const [classList, trashList, subjectList] = await Promise.all([
        listTeacherClasses(accessToken),
        listTeacherClassesTrash(accessToken),
        getTeacherClassSubjects(accessToken),
      ])

      setClasses(classList)
      setTrashClasses(trashList)
      setSubjects(subjectList)
      if (!selectedClassId && classList[0]?.id) {
        setSelectedClassId(classList[0].id)
      }
      setError(null)
    } catch (errorValue) {
      if (isAbortError(errorValue)) return
      setError(getErrorMessage(errorValue, 'Không thể tải dữ liệu lớp học'))
    } finally {
      setIsLoading(false)
    }
  }, [accessToken, selectedClassId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const selectedClass = useMemo(
    () => classes.find((item) => item.id === selectedClassId) ?? null,
    [classes, selectedClassId],
  )

  const handleCreateClass = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!accessToken) return

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('Vui lòng nhập tên lớp học.')
      return
    }

    setIsSaving(true)
    try {
      await createTeacherClass(accessToken, {
        title: trimmedTitle,
        description: description.trim() || undefined,
        price: parseOptionalNumber(price),
        maxStudents: parseOptionalNumber(maxStudents),
        type,
        subjectId: subjectId || undefined,
      })

      setTitle('')
      setDescription('')
      setPrice('')
      setMaxStudents('')
      setType('PUBLIC')
      setSubjectId('')
      setSuccess('Đã tạo lớp học mới.')
      setError(null)
      await loadData()
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể tạo lớp học'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteClass = async (classId: string) => {
    if (!accessToken) return

    try {
      await deleteTeacherClass(accessToken, classId)
      setSuccess('Đã chuyển lớp vào thùng rác.')
      setError(null)
      await loadData()
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể xóa lớp học'))
    }
  }

  const handleRestoreClass = async (classId: string) => {
    if (!accessToken) return

    try {
      await restoreTeacherClass(accessToken, classId)
      setSuccess('Đã khôi phục lớp học.')
      setError(null)
      await loadData()
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể khôi phục lớp học'))
    }
  }

  const handleCleanupTrash = async () => {
    if (!accessToken) return

    try {
      const result = await cleanupTeacherClassesTrash(accessToken)
      setSuccess(result.message ?? 'Đã dọn thùng rác lớp học.')
      setError(null)
      await loadData()
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể dọn thùng rác'))
    }
  }

  const handleExportAll = async () => {
    if (!accessToken) return

    try {
      const payload = await exportTeacherClassesAll(accessToken)
      const fileName = saveDownloadBlob(payload, 'teacher-classes-all.csv')
      setSuccess(`Đã tải file ${fileName}`)
      setError(null)
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể export lớp học'))
    }
  }

  const handleExportMembers = async () => {
    if (!accessToken || !selectedClassId) {
      setError('Vui lòng chọn lớp để export thành viên.')
      return
    }

    try {
      const payload = await exportTeacherClassMembersCsv(accessToken, selectedClassId)
      const fileName = saveDownloadBlob(payload, `teacher-class-members-${selectedClassId}.csv`)
      setSuccess(`Đã tải file ${fileName}`)
      setError(null)
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể export danh sách thành viên'))
    }
  }

  const handleLoadReviews = async () => {
    if (!accessToken) return

    try {
      const payload = await getTeacherClassReviewsDetailed(accessToken)
      setReviews(payload)
      setError(null)
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể tải đánh giá lớp học'))
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.pageTitle}>Quản lý lớp học</h2>
          <p className={styles.pageNote}>Tạo lớp, quản lý vòng đời lớp và export dữ liệu vận hành.</p>
        </div>
        <div className={styles.inlineActions}>
          <Button variant="secondary" onClick={() => { void loadData() }} disabled={isLoading}>
            {isLoading ? 'Đang tải...' : 'Làm mới'}
          </Button>
          <Button variant="secondary" onClick={handleExportAll}>Export lớp học</Button>
          <Button variant="secondary" onClick={handleExportMembers}>Export thành viên lớp đang chọn</Button>
          <Button variant="secondary" onClick={handleLoadReviews}>Tải đánh giá</Button>
          <Button variant="secondary" onClick={handleCleanupTrash}>Dọn thùng rác</Button>
        </div>
      </div>

      <form className={styles.formGrid} onSubmit={handleCreateClass}>
        <label>
          Tên lớp
          <input className={styles.input} value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          Môn học
          <select className={styles.select} value={subjectId} onChange={(event) => setSubjectId(event.target.value)}>
            <option value="">Chọn môn</option>
            {subjects.map((item) => (
              <option key={item.id} value={item.id}>{item.name ?? item.id}</option>
            ))}
          </select>
        </label>
        <label>
          Loại lớp
          <select className={styles.select} value={type} onChange={(event) => setType(event.target.value as 'PUBLIC' | 'PRIVATE')}>
            <option value="PUBLIC">PUBLIC</option>
            <option value="PRIVATE">PRIVATE</option>
          </select>
        </label>
        <label>
          Học phí
          <input className={styles.input} value={price} onChange={(event) => setPrice(event.target.value)} />
        </label>
        <label>
          Số học viên tối đa
          <input className={styles.input} value={maxStudents} onChange={(event) => setMaxStudents(event.target.value)} />
        </label>
        <label className={styles.fullWidth}>
          Mô tả
          <textarea className={styles.textarea} value={description} rows={3} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <div className={styles.fullWidth}>
          <Button type="submit" disabled={isSaving}>{isSaving ? 'Đang tạo...' : 'Tạo lớp mới'}</Button>
        </div>
      </form>

      {error ? <p className={styles.statusError}>{error}</p> : null}
      {success ? <p className={styles.statusSuccess}>{success}</p> : null}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Lớp học</th>
              <th>Loại</th>
              <th>Trạng thái</th>
              <th>Học viên</th>
              <th>Doanh thu</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {classes.length ? classes.map((item) => (
              <tr key={item.id} className={selectedClassId === item.id ? styles.tableActiveRow : ''}>
                <td>
                  <div>{item.title ?? item.classCode ?? item.id}</div>
                  <small>{item.id}</small>
                </td>
                <td>{item.type ?? '-'}</td>
                <td>{item.status ?? '-'}</td>
                <td>{item.studentCount ?? 0}</td>
                <td>{formatCurrency(item.totalRevenue)}</td>
                <td>
                  <div className={styles.inlineActions}>
                    <Button variant="secondary" onClick={() => setSelectedClassId(item.id)}>Chọn</Button>
                    <Button variant="secondary" onClick={() => { void handleDeleteClass(item.id) }}>Xóa</Button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={6} className={styles.emptyCell}>Chưa có lớp học đang hoạt động.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.grid2}>
        <article className={styles.listCard}>
          <h3 className={styles.cardTitle}>Thùng rác lớp học</h3>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tên lớp</th>
                  <th>Xóa lúc</th>
                  <th>Khôi phục</th>
                </tr>
              </thead>
              <tbody>
                {trashClasses.length ? trashClasses.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title ?? item.classCode ?? item.id}</td>
                    <td>{formatDateTime(item.deletedAt ?? undefined)}</td>
                    <td>
                      <Button variant="secondary" onClick={() => { void handleRestoreClass(item.id) }}>Khôi phục</Button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={3} className={styles.emptyCell}>Thùng rác đang trống.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className={styles.listCard}>
          <h3 className={styles.cardTitle}>Đánh giá mới nhất</h3>
          {selectedClass ? <p className={styles.pageNote}>Lớp đang chọn: <strong>{selectedClass.title ?? selectedClass.id}</strong></p> : null}
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Lớp</th>
                  <th>Học viên</th>
                  <th>Điểm</th>
                </tr>
              </thead>
              <tbody>
                {reviews.length ? reviews.slice(0, 10).map((item) => (
                  <tr key={item.id}>
                    <td>{item.classInfo.title ?? item.classInfo.id ?? '-'}</td>
                    <td>{item.student.fullName ?? item.student.email ?? '-'}</td>
                    <td>{item.rating ?? '-'}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={3} className={styles.emptyCell}>Nhấn "Tải đánh giá" để xem dữ liệu.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  )
}
