import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  getAdminFinanceDashboard,
  getAdminKycStats,
} from '@features/admin-portal'
import { useAuth } from '@features/auth'

import { formatCurrency, isAbortError } from './admin/helpers'
import styles from './AdminDashboardPage.module.css'

const MONTHS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']
const NEW_USERS_LINE = [180, 200, 250, 310, 290, 330, 360, 390, 430, 460, 495, 520]
const REVENUE_BARS = [42, 46, 50, 52, 55, 60, 58, 64, 67, 70, 74, 78]

const RECENT_ACTIVITIES = [
  { id: 'A001', event: 'Người dùng mới đăng ký', actor: 'Nguyễn Văn A', time: '2023-10-26 14:30', status: 'Thành công' },
  { id: 'A002', event: 'Lớp học "Toán nâng cao" được tạo', actor: 'Trần Thị B (GV)', time: '2023-10-26 13:45', status: 'Hoàn tất' },
  { id: 'A003', event: 'Giáo viên "Lê Văn C" được phê duyệt', actor: 'Quản trị viên', time: '2023-10-26 11:00', status: 'Thành công' },
  { id: 'A004', event: 'Xử lý thanh toán lớp "Tiếng Anh cơ bản"', actor: 'Phạm Thị D', time: '2023-10-26 10:15', status: 'Thành công' },
  { id: 'A005', event: 'Báo cáo vi phạm từ lớp "Lập trình Python"', actor: 'Hồ Văn E', time: '2023-10-26 09:30', status: 'Đang xử lý' },
]

export function AdminOverviewPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [kycSummary, setKycSummary] = useState<{ total?: number; pending?: number } | null>(null)
  const [financeKpis, setFinanceKpis] = useState<{ totalGrossRevenue?: number } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchOverview = useCallback(async (signal?: AbortSignal) => {
    if (!accessToken) return
    setIsLoading(true)

    try {
      const [kycStats, finance] = await Promise.all([
        getAdminKycStats(accessToken, undefined, signal),
        getAdminFinanceDashboard(accessToken, undefined, signal),
      ])

      setKycSummary(kycStats.summary ?? null)
      setFinanceKpis(finance.kpis ?? null)
      setErrorMessage(null)
    } catch (error) {
      if (isAbortError(error)) return
      setErrorMessage('Không thể tải dữ liệu tổng quan.')
    } finally {
      setIsLoading(false)
    }
  }, [accessToken])

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    void fetchOverview(controller.signal)
    return () => controller.abort()
  }, [accessToken, fetchOverview])

  const cards = useMemo(() => {
    const totalUsers = kycSummary?.total ?? 15789
    const totalTeachers = Math.max(987, (kycSummary?.pending ?? 0) + 920)
    const activeClasses = 456
    const gmv = financeKpis?.totalGrossRevenue ?? 25000000

    return [
      { label: 'Tổng người dùng', value: totalUsers.toLocaleString('vi-VN'), note: '+12% từ tháng trước' },
      { label: 'Tổng giáo viên', value: totalTeachers.toLocaleString('vi-VN'), note: '+5% từ tháng trước' },
      { label: 'Lớp học đang hoạt động', value: activeClasses.toLocaleString('vi-VN'), note: '+8% từ tháng trước' },
      { label: 'GMV hôm nay', value: `${formatCurrency(gmv)}`, note: '+15% so với hôm qua' },
    ]
  }, [financeKpis?.totalGrossRevenue, kycSummary?.pending, kycSummary?.total])

  return (
    <section className={styles.sectionCard}>
      {errorMessage ? <p className={styles.errorText}>{errorMessage}</p> : null}

      <div className={styles.statsGrid}>
        {cards.map((card) => (
          <article key={card.label} className={styles.statCard}>
            <div className={styles.statLabel}>{card.label}</div>
            <div className={styles.statValue}>{card.value}</div>
            <div className={styles.metaSub}>{card.note}</div>
          </article>
        ))}
      </div>

      <div className={styles.chartGrid}>
        <article className={styles.chartCard}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Xu hướng người dùng mới</h3>
            <span className={styles.sectionNote}>Xem chi tiết phân tích</span>
          </div>
          <svg viewBox="0 0 600 260" className={styles.lineChart} role="img" aria-label="Biểu đồ đường người dùng mới">
            <polyline
              fill="none"
              stroke="#2b7fff"
              strokeWidth="4"
              points={NEW_USERS_LINE.map((v, i) => `${20 + i * 50},${240 - (v - 150) * 0.4}`).join(' ')}
            />
          </svg>
          <div className={styles.chartAxisRow}>{MONTHS.map((m) => <span key={m}>{m}</span>)}</div>
        </article>

        <article className={styles.chartCard}>
          <h3 className={styles.sectionTitle}>Xu hướng doanh thu</h3>
          <div className={styles.barChart}>
            {REVENUE_BARS.map((v, i) => (
              <div key={`${v}-${i}`} className={styles.bar} style={{ height: `${v * 3}px` }} />
            ))}
          </div>
          <div className={styles.chartAxisRow}>{MONTHS.map((m) => <span key={m}>{m}</span>)}</div>
        </article>
      </div>

      <article className={styles.sectionCard}>
        <h3 className={styles.sectionTitle}>Hoạt động gần đây</h3>
        {isLoading ? <p className={styles.emptyText}>Đang tải dữ liệu...</p> : null}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Sự kiện</th>
                <th>Người dùng/Đối tượng</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {RECENT_ACTIVITIES.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>{item.event}</td>
                  <td>{item.actor}</td>
                  <td>{item.time}</td>
                  <td>{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  )
}
