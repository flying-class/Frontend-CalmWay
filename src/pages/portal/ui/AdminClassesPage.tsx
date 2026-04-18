import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  getAdminClassDetail,
  listAdminClasses,
  pauseAdminClass,
  resumeAdminClass,
  type AdminClassDetail,
  type AdminClassStatus,
} from '@features/admin-portal'
import { useAuth } from '@features/auth'
import { HttpError } from '@shared/api/http'

import styles from './AdminDashboardPage.module.css'

function getClassStatusBadge(status: string, s: typeof styles): string {
  if (status === 'Đang mở') return `${s.badge} ${s.badgeActive}`
  if (status === 'Tạm dừng') return `${s.badge} ${s.badgeSuspended}`
  return `${s.badge} ${s.badgeDefault}`
}

function mapBackendStatusToUi(status?: string): 'Đang mở' | 'Tạm dừng' | 'Đã kết thúc' {
  if (status === 'ACTIVE') return 'Đang mở'
  if (status === 'PAUSED') return 'Tạm dừng'
  return 'Đã kết thúc'
}

function formatDateTime(value?: string): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const h = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')

  return `${y}-${m}-${d} ${h}:${mm}`
}

export function AdminClassesPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminClassStatus>('ALL')
  const [rowsState, setRowsState] = useState<AdminClassDetail[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingClassId, setLoadingClassId] = useState<string | null>(null)

  const [selectedDetail, setSelectedDetail] = useState<AdminClassDetail | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  const pageCount = Math.max(1, Math.ceil((total || 0) / limit))
  const totalStudents = useMemo(
    () => rowsState.reduce((sum, row) => sum + (row.studentCount ?? 0), 0),
    [rowsState],
  )

  const readErrorMessage = (error: unknown, fallback: string): string => {
    if (error instanceof HttpError) {
      if (error.status === 404) {
        return 'Backend chưa có route /admin/classes (đang chạy bản cũ hoặc sai base URL).'
      }
      if (error.status === 400) {
        return 'Query không hợp lệ. Kiểm tra lại giá trị status (ACTIVE | PAUSED | PENDING_DELETE).'
      }
      if (error.status === 401) return 'Thiếu hoặc sai token đăng nhập.'
      if (error.status === 403) return 'Tài khoản không có quyền ADMIN.'

      const body = error.body as Record<string, unknown> | undefined
      const message =
        typeof body?.message === 'string'
          ? body.message
          : Array.isArray(body?.message)
            ? body.message.filter((item): item is string => typeof item === 'string').join(', ')
            : undefined
      return message ? `${fallback} (${message})` : fallback
    }
    return fallback
  }

  const isAbortLikeError = (error: unknown): boolean => {
    if (error instanceof DOMException && error.name === 'AbortError') return true
    if (error instanceof HttpError) {
      if (error.status === 0) {
        const bodyText = typeof error.body === 'string' ? error.body.toLowerCase() : JSON.stringify(error.body).toLowerCase()
        return bodyText.includes('abort') || bodyText.includes('canceled') || bodyText.includes('cancelled')
      }
    }
    return false
  }

  const fetchClasses = useCallback(async (signal?: AbortSignal) => {
    if (!accessToken) return

    setIsLoading(true)
    setError(null)

    try {
      const result = await listAdminClasses(
        accessToken,
        {
          q: keyword || undefined,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          page,
          limit,
        },
        signal,
      )

      setRowsState(result.items)
      setTotal(result.meta?.total ?? result.items.length)
    } catch (error) {
      if (isAbortLikeError(error)) return
      setRowsState([])
      setTotal(0)
      setError(readErrorMessage(error, 'Không thể tải danh sách lớp học.'))
    } finally {
      setIsLoading(false)
    }
  }, [accessToken, keyword, statusFilter, page, limit])

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    void fetchClasses(controller.signal)
    return () => controller.abort()
  }, [accessToken, fetchClasses])

  const handleViewClass = async (classId: string) => {
    if (!accessToken) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
      return
    }

    setError(null)
    setMessage(null)
    setLoadingClassId(classId)

    try {
      const detail = await getAdminClassDetail(accessToken, classId)
      setSelectedDetail(detail)
      setIsDetailOpen(true)
    } catch (error) {
      setError(readErrorMessage(error, 'Không thể tải chi tiết lớp học.'))
    } finally {
      setLoadingClassId(null)
    }
  }

  const handleTogglePause = async (row: AdminClassDetail) => {
    if (!accessToken) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
      return
    }

    setError(null)
    setMessage(null)
    setLoadingClassId(row.id)

    try {
      const currentStatus = mapBackendStatusToUi(row.status)

      if (currentStatus === 'Tạm dừng') {
        await resumeAdminClass(accessToken, row.id)
        setMessage(`Đã mở lại lớp ${row.id}.`)
      } else if (currentStatus === 'Đang mở') {
        await pauseAdminClass(accessToken, row.id)
        setMessage(`Đã tạm dừng lớp ${row.id}.`)
      }

      await fetchClasses()
    } catch (error) {
      setError(readErrorMessage(error, 'Không thể cập nhật trạng thái lớp học.'))
    } finally {
      setLoadingClassId(null)
    }
  }

  return (
    <section className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Quản lý lớp học</h2>
          <p className={styles.sectionNote}>Đã tích hợp API: GET /admin/classes, GET /admin/classes/:id, PATCH /admin/classes/:id/pause, PATCH /admin/classes/:id/resume</p>
        </div>
      </div>

      {message ? <p className={styles.metaNote}>{message}</p> : null}
      {error ? <p className={styles.errorText}>{error}</p> : null}

      <div className={styles.statsGrid}>
        <article className={styles.statCard}><div className={styles.statLabel}>Lớp trang hiện tại</div><div className={styles.statValue}>{rowsState.length}</div></article>
        <article className={styles.statCard}><div className={styles.statLabel}>Tổng học viên</div><div className={styles.statValue}>{totalStudents}</div></article>
        <article className={styles.statCard}><div className={styles.statLabel}>Đang mở</div><div className={styles.statValue}>{rowsState.filter((row) => mapBackendStatusToUi(row.status) === 'Đang mở').length}</div></article>
        <article className={styles.statCard}><div className={styles.statLabel}>Tạm dừng</div><div className={styles.statValue}>{rowsState.filter((row) => mapBackendStatusToUi(row.status) === 'Tạm dừng').length}</div></article>
      </div>

      <div className={styles.filterPanel}>
        <input
          className={styles.input}
          value={keywordInput}
          onChange={(event) => setKeywordInput(event.target.value)}
          placeholder="Tìm theo id, title, classCode..."
        />
        <button
          type="button"
          className={styles.secondaryTiny}
          onClick={() => {
            setPage(1)
            setKeyword(keywordInput.trim())
          }}
        >
          Tìm kiếm
        </button>
        <div className={styles.filterRow}>
          <label className={styles.filterLabel} htmlFor="class-status">Trạng thái</label>
          <select
            id="class-status"
            className={styles.select}
            value={statusFilter}
            onChange={(event) => {
              setPage(1)
              setStatusFilter(event.target.value as 'ALL' | AdminClassStatus)
            }}
          >
            <option value="ALL">Tất cả</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="PAUSED">PAUSED</option>
            <option value="PENDING_DELETE">PENDING_DELETE</option>
          </select>
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.classColId}>Mã lớp</th>
              <th className={styles.classColTitle}>Tên lớp</th>
              <th className={styles.classColTeacher}>Giáo viên ID</th>
              <th className={styles.classColCategory}>Danh mục</th>
              <th className={styles.classColStudents}>Học viên</th>
              <th className={styles.classColProgress}>Tiến độ</th>
              <th className={styles.classColStatus}>Trạng thái</th>
              <th className={styles.classColUpdated}>Cập nhật</th>
              <th className={styles.classColActions}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rowsState.length ? rowsState.map((row) => {
              const uiStatus = mapBackendStatusToUi(row.status)
              const progress = row.maxStudents ? `${Math.round(((row.studentCount ?? 0) / row.maxStudents) * 100)}%` : '-'

              return (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td>{row.title ?? 'Không có'}</td>
                  <td>{row.teacherId ?? 'Không có'}</td>
                  <td>{row.subject?.name ?? 'Không có'}</td>
                  <td>{row.studentCount ?? 0}</td>
                  <td>{progress}</td>
                  <td><span className={getClassStatusBadge(uiStatus, styles)}>{uiStatus}</span></td>
                  <td>{formatDateTime(row.createdAt)}</td>
                  <td className={styles.classActionCell}>
                    <div className={styles.classActionWrap}>
                      <button type="button" className={styles.classActionPrimaryBtn} onClick={() => { void handleViewClass(row.id) }} disabled={loadingClassId === row.id}>
                        {loadingClassId === row.id ? 'Đang tải...' : 'Xem lớp'}
                      </button>
                      <button
                        type="button"
                        className={styles.classActionSecondaryBtn}
                        onClick={() => { void handleTogglePause(row) }}
                        disabled={loadingClassId === row.id || uiStatus === 'Đã kết thúc'}
                      >
                        {uiStatus === 'Tạm dừng' ? 'Mở lại' : 'Tạm dừng'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            }) : (
              <tr>
                <td colSpan={9} className={styles.emptyCell}>{isLoading ? 'Đang tải lớp học...' : 'Không có lớp phù hợp bộ lọc.'}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.paginationRow}>
        <span className={styles.metaSub}>Trang {page} / {pageCount} - Tổng {total} lớp</span>
        <div className={styles.inlineActions}>
          <button type="button" className={styles.pageButton} onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Trước</button>
          <button type="button" className={styles.pageButton} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={page >= pageCount}>Sau</button>
        </div>
      </div>

      {isDetailOpen && selectedDetail ? (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label="Chi tiết lớp học">
          <div className={styles.modal}>
            <h3 className={styles.modalTitle}>Chi tiết lớp học</h3>
            <div className={styles.detailGrid}>
              <div><strong>ID:</strong> {selectedDetail.id}</div>
              <div><strong>Mã lớp:</strong> {selectedDetail.classCode ?? 'Không có'}</div>
              <div><strong>Tên lớp:</strong> {selectedDetail.title ?? 'Không có'}</div>
              <div><strong>Giáo viên ID:</strong> {selectedDetail.teacherId ?? 'Không có'}</div>
              <div><strong>Môn học:</strong> {selectedDetail.subject?.name ?? 'Không có'}</div>
              <div><strong>Trạng thái:</strong> {mapBackendStatusToUi(selectedDetail.status)}</div>
              <div><strong>Số học viên:</strong> {selectedDetail.studentCount ?? 0}</div>
              <div><strong>Doanh thu:</strong> {selectedDetail.totalRevenue?.toLocaleString('vi-VN') ?? 0}đ</div>
              <div><strong>Giá:</strong> {selectedDetail.price?.toLocaleString('vi-VN') ?? 0}đ</div>
              <div><strong>Loại:</strong> {selectedDetail.type ?? 'Không có'}</div>
            </div>
            <div className={styles.modalActions}>
              <button type="button" className={styles.pageButton} onClick={() => setIsDetailOpen(false)}>Đóng</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
