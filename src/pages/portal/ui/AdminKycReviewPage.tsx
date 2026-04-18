import { useCallback, useEffect, useMemo, useState } from 'react'
import { Clock3, X } from 'lucide-react'

import {
  getAdminKycStats,
  listAdminKycRequests,
  reviewAdminKycRequest,
  type AdminKycRequest,
  type AdminKycReviewStatus,
  type KycStatus,
} from '@features/admin-portal'
import { useAuth } from '@features/auth'
import { normalizeStorageUrlsForBrowser } from '@shared/lib/storageUrl'
import { Button } from '@shared/ui/Button'

import { formatDateTime, formatStatusLabel, getBadgeClassName, isAbortError } from './admin/helpers'
import styles from './AdminDashboardPage.module.css'

type KycFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'
type ReviewMode = 'APPROVED' | 'REJECTED'

const KYC_FILTER_OPTIONS: Array<{ value: KycFilter; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Đã từ chối' },
]

function resolveIdentityDocumentLink(request: AdminKycRequest): string | null {
  const first = [
    request.secureIdentityCardUrl,
    request.identityCardUrl,
    request.secureImageUrl,
    request.documentUrl,
  ].find((value) => typeof value === 'string' && !!value.trim())

  return first ?? null
}

function resolveSupportingDocumentLinks(request: AdminKycRequest): string[] {
  return normalizeStorageUrlsForBrowser([
    ...request.secureSupportingDocumentUrls,
    ...request.supportingDocumentUrls,
    ...request.certificateUrls,
  ].filter((value): value is string => typeof value === 'string' && !!value.trim()))
}

function isImageDocumentUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp|bmp|svg|avif)(?:$|\?|#)/i.test(url)
}

function buildApprovalEmail(request: AdminKycRequest): string {
  const teacherName = request.teacherName ?? request.teacherId ?? 'Giáo viên'
  return [
    `Kính gửi ${teacherName},`,
    '',
    'Chúng tôi vui mừng thông báo rằng đơn đăng ký của bạn để trở thành giáo viên trên nền tảng của chúng tôi đã được phê duyệt!',
    '',
    'Chúng tôi rất mong được chào đón bạn vào cộng đồng giáo viên và tin rằng bạn sẽ đóng góp giá trị lớn cho học sinh.',
    '',
    'Để bắt đầu, vui lòng đăng nhập vào tài khoản và hoàn tất hồ sơ giáo viên nếu chưa hoàn thiện. Bạn có thể bắt đầu tạo khóa học và đặt lịch dạy.',
    '',
    'Nếu bạn có bất kỳ câu hỏi nào, đừng ngần ngại liên hệ đội ngũ hỗ trợ của chúng tôi.',
    '',
    'Trân trọng,',
    'Đội ngũ Quản trị E-Learning',
  ].join('\n')
}

function buildRejectEmail(request: AdminKycRequest, reason: string): string {
  const teacherName = request.teacherName ?? request.teacherId ?? 'Giáo viên'
  const resolvedReason = reason.trim() || 'Hồ sơ chưa đáp ứng yêu cầu xác minh KYC.'

  return [
    `Kính gửi ${teacherName},`,
    '',
    'Chúng tôi rất tiếc phải thông báo rằng hồ sơ đăng ký giáo viên của bạn hiện chưa được phê duyệt.',
    '',
    `Lý do: ${resolvedReason}`,
    '',
    'Bạn có thể cập nhật thông tin và nộp lại hồ sơ KYC bất kỳ lúc nào.',
    '',
    'Nếu cần hỗ trợ thêm, vui lòng liên hệ đội ngũ hỗ trợ của chúng tôi.',
    '',
    'Trân trọng,',
    'Đội ngũ Quản trị E-Learning',
  ].join('\n')
}

export function AdminKycReviewPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [statusFilter, setStatusFilter] = useState<KycFilter>('PENDING')
  const [requests, setRequests] = useState<AdminKycRequest[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reviewingRequestId, setReviewingRequestId] = useState<string | null>(null)
  const [stats, setStats] = useState<{
    total?: number
    pending?: number
    approved?: number
    rejected?: number
    approvalRate?: number
  } | null>(null)

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [reviewMode, setReviewMode] = useState<ReviewMode>('APPROVED')
  const [rejectionReason, setRejectionReason] = useState('Hồ sơ chưa hợp lệ')

  const openRequestModal = (requestId: string, mode: ReviewMode = 'APPROVED') => {
    setSelectedRequestId(requestId)
    setReviewMode(mode)
    setIsModalOpen(true)
  }

  const fetchRequests = useCallback(async (signal?: AbortSignal) => {
    if (!accessToken) return
    setIsLoading(true)

    try {
      const [listResult, statsResult] = await Promise.all([
        listAdminKycRequests(
          accessToken,
          {
            page: 1,
            limit: 20,
            status: statusFilter === 'ALL' ? undefined : (statusFilter as KycStatus),
          },
          signal,
        ),
        getAdminKycStats(accessToken, undefined, signal),
      ])

      setRequests(listResult.items)
      setStats(statsResult.summary ?? null)
      setErrorMessage(null)
    } catch (error) {
      if (isAbortError(error)) return
      setRequests([])
      setErrorMessage('Không thể tải danh sách KYC chờ duyệt.')
    } finally {
      setIsLoading(false)
    }
  }, [accessToken, statusFilter])

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    void fetchRequests(controller.signal)
    return () => controller.abort()
  }, [accessToken, fetchRequests])

  useEffect(() => {
    if (!requests.length) {
      setSelectedRequestId(null)
      return
    }

    if (selectedRequestId && requests.some((item) => item.id === selectedRequestId)) return
    setSelectedRequestId(requests[0]?.id ?? null)
  }, [requests, selectedRequestId])

  const selectedRequest = useMemo(
    () => requests.find((item) => item.id === selectedRequestId) ?? null,
    [requests, selectedRequestId],
  )

  const previewEmail = useMemo(() => {
    if (!selectedRequest) return ''
    return reviewMode === 'APPROVED'
      ? buildApprovalEmail(selectedRequest)
      : buildRejectEmail(selectedRequest, rejectionReason)
  }, [selectedRequest, reviewMode, rejectionReason])

  const historyItems = useMemo(() => {
    if (!selectedRequest) return []

    return [
      {
        label: 'Đã tạo hồ sơ bởi Hệ thống',
        time: formatDateTime(selectedRequest.createdAt ?? selectedRequest.submittedAt),
      },
      {
        label: selectedRequest.reviewedBy ? `Đã xử lý bởi ${selectedRequest.reviewedBy}` : 'Đã gửi phê duyệt',
        time: formatDateTime(selectedRequest.reviewedAt ?? selectedRequest.submittedAt),
      },
      {
        label: selectedRequest.status === 'REJECTED' ? 'Từ chối hồ sơ' : selectedRequest.status === 'APPROVED' ? 'Phê duyệt hồ sơ' : 'Đang chờ xử lý',
        time: formatDateTime(selectedRequest.reviewedAt ?? selectedRequest.submittedAt),
      },
    ].filter((item) => !!item.time)
  }, [selectedRequest])

  const identityDocumentLink = useMemo(
    () => (selectedRequest ? resolveIdentityDocumentLink(selectedRequest) : null),
    [selectedRequest],
  )

  const supportingDocumentLinks = useMemo(
    () => (selectedRequest ? resolveSupportingDocumentLinks(selectedRequest) : []),
    [selectedRequest],
  )

  const handleConfirmReview = async () => {
    if (!accessToken || !selectedRequest) return

    const status: AdminKycReviewStatus = reviewMode
    const rejection = status === 'REJECTED' ? rejectionReason.trim() || 'Hồ sơ chưa hợp lệ' : null

    setReviewingRequestId(selectedRequest.id)
    setErrorMessage(null)

    try {
      await reviewAdminKycRequest(accessToken, selectedRequest.id, {
        status,
        rejectionReason: rejection,
      })
      await fetchRequests()
      setIsModalOpen(false)
    } catch (error) {
      if (isAbortError(error)) return
      setErrorMessage('Duyệt hồ sơ KYC thất bại. Vui lòng thử lại.')
    } finally {
      setReviewingRequestId(null)
    }
  }

  const statCards = useMemo(
    () => [
      { label: 'Tổng hồ sơ', value: stats?.total },
      { label: 'Chờ duyệt', value: stats?.pending },
      { label: 'Đã duyệt', value: stats?.approved },
      { label: 'Đã từ chối', value: stats?.rejected },
      { label: 'Tỷ lệ duyệt', value: stats?.approvalRate !== undefined ? `${stats.approvalRate}%` : undefined },
    ],
    [stats],
  )

  return (
    <section className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Phê duyệt giáo viên</h2>
          <p className={styles.sectionNote}>Nguồn: <code>GET /admin/kyc</code>, <code>PATCH /admin/kyc/:id/review</code></p>
        </div>

        <div className={styles.filterRow}>
          <label htmlFor="kyc-filter" className={styles.filterLabel}>Trạng thái</label>
          <select
            id="kyc-filter"
            className={styles.select}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as KycFilter)}
          >
            {KYC_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <Button variant="secondary" onClick={() => { void fetchRequests() }} disabled={isLoading}>
            {isLoading ? 'Đang tải...' : 'Làm mới'}
          </Button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        {statCards.map((card) => (
          <article key={card.label} className={styles.statCard}>
            <div className={styles.statLabel}>{card.label}</div>
            <div className={styles.statValue}>{card.value ?? 'Không có'}</div>
          </article>
        ))}
      </div>

      {errorMessage && <p className={styles.errorText}>{errorMessage}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Mã hồ sơ</th>
              <th>Giáo viên</th>
              <th>Trạng thái</th>
              <th>Nộp lúc</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {requests.length ? requests.map((request) => (
              <tr key={request.id}>
                <td>{request.id}</td>
                <td>
                  <div>{request.teacherName ?? 'Không có'}</div>
                  <div className={styles.metaSub}>{request.teacherEmail ?? 'Không có'}</div>
                </td>
                <td>
                  <span className={getBadgeClassName(request.status, styles)}>{formatStatusLabel(request.status)}</span>
                </td>
                <td>{formatDateTime(request.createdAt ?? request.submittedAt)}</td>
                <td>
                  <div className={styles.inlineActions}>
                    <Button variant="secondary" onClick={() => openRequestModal(request.id, 'APPROVED')}>
                      Xem chi tiết
                    </Button>
                    <Button onClick={() => openRequestModal(request.id, 'APPROVED')}>
                      Phê duyệt
                    </Button>
                    <Button variant="secondary" onClick={() => openRequestModal(request.id, 'REJECTED')}>
                      Từ chối
                    </Button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={5} className={styles.emptyCell}>{isLoading ? 'Đang tải hồ sơ KYC...' : 'Không có hồ sơ theo bộ lọc hiện tại.'}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && selectedRequest ? (
        <div className={styles.modalBackdropStrong}>
          <div className={styles.reviewModal}>
            <header className={styles.reviewModalHeader}>
              <div>
                <h3 className={styles.reviewModalTitle}>Phê duyệt hoặc Từ chối Giáo viên</h3>
                <p className={styles.reviewModalSub}>Quản lý trạng thái đăng ký của giáo viên {selectedRequest.teacherId ?? selectedRequest.id}.</p>
              </div>
              <button type="button" className={styles.iconGhostBtn} onClick={() => setIsModalOpen(false)} aria-label="Đóng">
                <X size={16} />
              </button>
            </header>

            <div className={styles.reviewModeSwitch}>
              <button
                type="button"
                className={`${styles.reviewModeBtn} ${reviewMode === 'APPROVED' ? styles.reviewModeBtnActive : ''}`.trim()}
                onClick={() => setReviewMode('APPROVED')}
              >
                Phê duyệt
              </button>
              <button
                type="button"
                className={`${styles.reviewModeBtn} ${reviewMode === 'REJECTED' ? styles.reviewModeBtnActive : ''}`.trim()}
                onClick={() => setReviewMode('REJECTED')}
              >
                Từ chối
              </button>
            </div>

            <section className={styles.reviewBlock}>
              <h4>Tài liệu KYC</h4>
              <div className={styles.reviewDocGrid}>
                <div className={styles.reviewDocCard}>
                  <p className={styles.reviewDocTitle}>CCCD/CMND</p>
                  {identityDocumentLink ? (
                    <a className={styles.reviewDocLink} href={identityDocumentLink} target="_blank" rel="noreferrer">
                      {isImageDocumentUrl(identityDocumentLink)
                        ? <img src={identityDocumentLink} alt="CCCD/CMND" className={styles.reviewDocThumb} />
                        : <span className={styles.reviewDocFile}>Mở tệp CCCD/CMND</span>}
                    </a>
                  ) : (
                    <p className={styles.reviewDocEmpty}>Không có tệp CCCD/CMND</p>
                  )}
                </div>

                <div className={styles.reviewDocCard}>
                  <p className={styles.reviewDocTitle}>Chứng chỉ/Tài liệu hỗ trợ ({supportingDocumentLinks.length})</p>
                  {supportingDocumentLinks.length ? (
                    <div className={styles.reviewDocList}>
                      {supportingDocumentLinks.map((link, index) => (
                        <a key={`${link}-${index}`} className={styles.reviewDocLink} href={link} target="_blank" rel="noreferrer">
                          {isImageDocumentUrl(link)
                            ? <img src={link} alt={`Tài liệu ${index + 1}`} className={styles.reviewDocThumb} />
                            : <span className={styles.reviewDocFile}>Tài liệu {index + 1}</span>}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.reviewDocEmpty}>Không có chứng chỉ/tài liệu hỗ trợ</p>
                  )}
                </div>
              </div>
            </section>

            <section className={styles.reviewBlock}>
              <h4>Email Thông báo {reviewMode === 'APPROVED' ? 'Phê duyệt' : 'Từ chối'}</h4>
              {reviewMode === 'REJECTED' ? (
                <input
                  className={styles.input}
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  placeholder="Nhập lý do từ chối"
                />
              ) : null}
              <pre className={styles.reviewEmailPreview}>{previewEmail}</pre>
            </section>

            <section className={styles.reviewBlock}>
              <h4>Lịch sử trạng thái duyệt</h4>
              <div className={styles.reviewHistoryList}>
                {historyItems.map((item, index) => (
                  <div key={`${item.label}-${index}`} className={styles.reviewHistoryItem}>
                    <div>
                      <div className={styles.reviewHistoryLabel}>{item.label}</div>
                      <div className={styles.reviewHistoryTime}>{item.time}</div>
                    </div>
                    <Clock3 size={15} />
                  </div>
                ))}
              </div>
            </section>

            <footer className={styles.reviewModalFooter}>
              <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Hủy</Button>
              <Button onClick={() => { void handleConfirmReview() }} disabled={reviewingRequestId === selectedRequest.id}>
                {reviewingRequestId === selectedRequest.id
                  ? 'Đang xử lý...'
                  : reviewMode === 'APPROVED'
                    ? 'Xác nhận Phê duyệt'
                    : 'Xác nhận Từ chối'}
              </Button>
            </footer>
          </div>
        </div>
      ) : null}
    </section>
  )
}
