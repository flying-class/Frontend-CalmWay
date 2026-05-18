import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  listAdminTransactions,
  type AdminTransaction,
  type TransactionStatus,
} from '@features/admin-portal'
import { useAuth } from '@features/auth'
import { HttpError } from '@shared/api'

import { formatCurrency, formatDateTime, isAbortError } from './admin/helpers'
import styles from './AdminDashboardPage.module.css'

function readBackendErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== 'object') return undefined
  const record = body as Record<string, unknown>

  const direct = record.message
  if (typeof direct === 'string' && direct.trim()) return direct
  if (Array.isArray(direct)) {
    const first = direct.find((item) => typeof item === 'string' && item.trim())
    if (typeof first === 'string') return first
  }

  return undefined
}

function readErrorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    const backendMessage = readBackendErrorMessage(error.body)
    if (backendMessage) return backendMessage
    if (error.status === 400) return 'Bộ lọc ngày hoặc trạng thái không hợp lệ.'
    if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    if (error.status === 403) return 'Bạn không có quyền xem dữ liệu giao dịch.'
    if (error.status === 404) return 'Không tìm thấy endpoint giao dịch từ frontend.'
    if (error.status >= 500) return 'Máy chủ đang bận, vui lòng thử lại sau.'
    return 'Không thể tải dữ liệu giao dịch.'
  }
  return 'Không thể tải dữ liệu giao dịch.'
}

type StatusFilterValue = 'ALL' | TransactionStatus

export function AdminFinancePage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [query, setQuery] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('ALL')
  const [page, setPage] = useState(1)
  const [limit] = useState(20)

  const [transactions, setTransactions] = useState<AdminTransaction[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchTransactions = useCallback(async (signal?: AbortSignal) => {
    if (!accessToken) return

    if (startDate && endDate && startDate > endDate) {
      setErrorMessage('Ngày bắt đầu không được lớn hơn ngày kết thúc.')
      return
    }

    setIsLoading(true)

    try {
      const payload = await listAdminTransactions(
        accessToken,
        {
          q: query.trim() || undefined,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          limit,
        },
        signal,
      )

      setTransactions(payload.items)

      const totalValue = payload.meta?.total ?? payload.items.length
      setTotal(totalValue)

      const lastPageValue =
        payload.meta?.lastPage ??
        Math.max(1, Math.ceil(totalValue / (payload.meta?.limit ?? limit)))
      setTotalPages(lastPageValue)

      setErrorMessage(null)
    } catch (error) {
      if (isAbortError(error)) return
      setTransactions([])
      setTotal(null)
      setErrorMessage(readErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }, [accessToken, endDate, limit, page, query, startDate, statusFilter])

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    void fetchTransactions(controller.signal)
    return () => controller.abort()
  }, [accessToken, fetchTransactions])

  const canPrev = page > 1
  const canNext = page < totalPages
  const showingCount = useMemo(() => transactions.length, [transactions.length])

  return (
    <section className={styles.sectionCard}>
      <div>
        <p className={styles.metaSub}>Tài chính / Lịch sử giao dịch</p>
        <h2 className={styles.sectionTitle}>Lịch sử giao dịch - Chi tiết</h2>
      </div>

      <article className={styles.sectionCard}>
        <h3 className={styles.sectionTitle}>Bộ lọc giao dịch</h3>
        <p className={styles.metaNote}>Lọc giao dịch theo ID, transactionRef, trạng thái hoặc khoảng thời gian.</p>

        <div className={styles.filterPanel}>
          <input
            className={styles.input}
            placeholder="Tìm kiếm theo mã giao dịch..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <input
            className={styles.input}
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            placeholder="Từ ngày"
          />
          <input
            className={styles.input}
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            placeholder="Đến ngày"
          />
          <select className={styles.select} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilterValue)}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING">Đang chờ</option>
            <option value="SUCCESS">Thành công</option>
            <option value="FAILED">Thất bại</option>
            <option value="REFUNDED">Hoàn tiền</option>
          </select>
        </div>

        <div className={styles.inlineActions}>
          <button
            type="button"
            className={styles.secondaryTiny}
            onClick={() => {
              setPage(1)
              void fetchTransactions()
            }}
          >
            {isLoading ? 'Đang tải...' : 'Tìm kiếm'}
          </button>
        </div>
      </article>

      {errorMessage ? <p className={styles.errorText}>{errorMessage}</p> : null}

      <article className={styles.sectionCard}>
        <h3 className={styles.sectionTitle}>Lịch sử giao dịch</h3>
        <p className={styles.metaNote}>Danh sách chi tiết tất cả giao dịch trên nền tảng.</p>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Mã giao dịch</th>
                <th>Khóa học</th>
                <th>Giáo viên</th>
                <th>Học sinh</th>
                <th>Số tiền</th>
                <th>Phí nền tảng</th>
                <th>GV nhận</th>
                <th>Thanh toán</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((row) => (
                <tr key={row.id}>
                  <td>{row.transactionRef ?? row.id}</td>
                  <td>{row.course?.title ?? 'Không có'}</td>
                  <td>{row.teacher?.fullName ?? row.teacher?.email ?? 'Không có'}</td>
                  <td>{row.student?.fullName ?? row.student?.email ?? 'Không có'}</td>
                  <td>{formatCurrency(row.amount)}</td>
                  <td>{formatCurrency(row.platformFee)}</td>
                  <td>{formatCurrency(row.instructorRevenue)}</td>
                  <td>{row.paymentMethod ?? 'Không rõ'}</td>
                  <td>
                    <span
                      className={
                        row.status === 'SUCCESS'
                          ? styles.badgeActiveText
                          : row.status === 'PENDING'
                            ? styles.badgePending
                            : row.status === 'REFUNDED'
                              ? styles.badgeDefault
                              : styles.badgeLockedText
                      }
                    >
                      {row.status === 'SUCCESS'
                        ? 'Thành công'
                        : row.status === 'PENDING'
                          ? 'Đang chờ'
                          : row.status === 'REFUNDED'
                            ? 'Hoàn tiền'
                            : 'Thất bại'}
                    </span>
                  </td>
                  <td>{formatDateTime(row.createdAt)}</td>
                </tr>
              ))}
              {!transactions.length ? (
                <tr>
                  <td colSpan={10} className={styles.emptyCell}>Không có giao dịch phù hợp.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className={styles.paginationRow}>
          <span className={styles.metaNote}>
            {total === null
              ? 'Chưa có dữ liệu giao dịch.'
              : `Hiển thị ${showingCount} trên tổng số ${total} giao dịch. Trang ${page}/${Math.max(1, totalPages)}.`}
          </span>
          <div className={styles.inlineActions}>
            <button
              type="button"
              className={styles.pageButton}
              disabled={!canPrev || isLoading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Trước
            </button>
            <button
              type="button"
              className={styles.pageButton}
              disabled={!canNext || isLoading}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Tiếp
            </button>
          </div>
        </div>
      </article>
    </section>
  )
}
