import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import {
  getHomePathForUser,
  getLecturerKycMe,
  getRoleFromUser,
  submitKycDocument,
  type LecturerKycMeResponseDto,
  useAuth,
} from '@features/auth'
import { HttpError, getApiBaseUrl, getHealthReadiness } from '@shared/api'
import { getVietnameseErrorMessage } from '@shared/lib/errorMessage'
import { pickFirstString } from '@shared/lib/pick'
import { Button } from '@shared/ui/Button'

import styles from './PortalPage.module.css'

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const MAX_SUPPORTING_DOCUMENTS = 10
const KYC_SUBMIT_TIMEOUT_MS = 30_000
const READINESS_TIMEOUT_MS = 5_000

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    error.name === 'AbortError'
  ) || (
    !!error &&
    typeof error === 'object' &&
    'name' in error &&
    (error as { name?: string }).name === 'AbortError'
  )
}

function extractErrorText(body: unknown): string {
  if (typeof body === 'string') return body
  if (body && typeof body === 'object' && 'message' in body) {
    const record = body as { message?: unknown }
    if (typeof record.message === 'string') {
      return record.message
    }
  }

  return ''
}

function isTimeoutHttpError(error: HttpError): boolean {
  const details = `${error.message} ${extractErrorText(error.body)}`
  return /timeout|exceeded|ECONNABORTED|ETIMEDOUT/i.test(details)
}

function resolveKycSubmitEndpoint(): string {
  const base = getApiBaseUrl().replace(/\/+$/, '')
  return `${base}/kyc/submit`
}

function resolveReadinessEndpoint(): string {
  const base = getApiBaseUrl().replace(/\/+$/, '')
  return `${base}/health/readiness`
}

function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

async function buildReadinessHint(readinessEndpoint: string): Promise<string> {
  try {
    await getHealthReadiness(undefined, READINESS_TIMEOUT_MS)
    return (
      `Readiness vẫn phản hồi tại ${readinessEndpoint}. ` +
      'Nhiều khả năng backend đang treo ở bước xử lý upload/storage.'
    )
  } catch (error) {
    if (error instanceof HttpError && error.status > 0) {
      return `Readiness trả về HTTP ${error.status} tại ${readinessEndpoint}.`
    }

    return `Không kiểm tra được ${readinessEndpoint}.`
  }
}

function validateSelectedFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'Định dạng tệp không hợp lệ. Chỉ chấp nhận JPG, PNG, WEBP hoặc PDF.'
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Kích thước mỗi tệp tối đa là 5MB.'
  }

  return null
}

function toFileFingerprint(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`
}

function deduplicateFiles(files: File[]): File[] {
  const map = new Map<string, File>()
  files.forEach((file) => {
    map.set(toFileFingerprint(file), file)
  })
  return Array.from(map.values())
}

function canSubmitFromKycState(kycState: LecturerKycMeResponseDto | null): boolean {
  if (!kycState) return true
  if (!kycState.submitted) return true
  if (kycState.status === 'REJECTED') return true
  if (kycState.requiresKycSubmission) return true
  if (kycState.canResubmit) return true
  return false
}

export function TeacherKycPage() {
  const navigate = useNavigate()
  const { session, logout } = useAuth()
  const accessToken = session?.accessToken
  const userRole = getRoleFromUser(session?.user)
  const fallbackHomePath = getHomePathForUser(session?.user)
  const displayName = pickFirstString(session?.user, ['fullName', 'name']) ?? 'bạn'

  const [identityCard, setIdentityCard] = useState<File | null>(null)
  const [supportingDocuments, setSupportingDocuments] = useState<File[]>([])
  const [kycState, setKycState] = useState<LecturerKycMeResponseDto | null>(null)
  const [isLoadingKycState, setIsLoadingKycState] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const kycSubmitEndpoint = useMemo(() => resolveKycSubmitEndpoint(), [])
  const readinessEndpoint = useMemo(() => resolveReadinessEndpoint(), [])

  useEffect(() => {
    if (!accessToken || userRole !== 'LECTURER') {
      setIsLoadingKycState(false)
      return
    }

    const controller = new AbortController()

    const run = async () => {
      setIsLoadingKycState(true)
      try {
        const snapshot = await getLecturerKycMe(accessToken, controller.signal)

        if (snapshot.canAccessDashboard || snapshot.status === 'APPROVED') {
          navigate('/instructor/dashboard', { replace: true })
          return
        }

        if (snapshot.isKycPendingReview || snapshot.status === 'PENDING') {
          navigate('/lecturer/kyc-pending', { replace: true })
          return
        }

        setKycState(snapshot)
      } catch (error) {
        if (isAbortError(error)) return
        setErrorMessage('Không thể tải trạng thái KYC hiện tại.')
      } finally {
        setIsLoadingKycState(false)
      }
    }

    void run()

    return () => controller.abort()
  }, [accessToken, navigate, userRole])

  if (userRole && userRole !== 'LECTURER') {
    return <Navigate to={fallbackHomePath ?? '/dashboard'} replace />
  }

  const canSubmitNow = canSubmitFromKycState(kycState)

  const handleIdentityCardChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''

    if (!file) {
      setIdentityCard(null)
      return
    }

    const validationError = validateSelectedFile(file)
    if (validationError) {
      setIdentityCard(null)
      setErrorMessage(validationError)
      return
    }

    setErrorMessage(null)
    setIdentityCard(file)
  }

  const handleSupportingDocumentsChange = (event: ChangeEvent<HTMLInputElement>) => {
    const incomingFiles = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!incomingFiles.length) return

    for (const file of incomingFiles) {
      const validationError = validateSelectedFile(file)
      if (validationError) {
        setErrorMessage(validationError)
        return
      }
    }

    const merged = deduplicateFiles([...supportingDocuments, ...incomingFiles])
    if (merged.length > MAX_SUPPORTING_DOCUMENTS) {
      setErrorMessage(`Tối đa ${MAX_SUPPORTING_DOCUMENTS} tài liệu hỗ trợ.`)
      return
    }

    setErrorMessage(null)
    setSupportingDocuments(merged)
  }

  const removeSupportingFile = (target: File) => {
    setSupportingDocuments((current) =>
      current.filter((file) => toFileFingerprint(file) !== toFileFingerprint(target)),
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!accessToken) {
      setErrorMessage('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại rồi thử gửi KYC.')
      return
    }

    if (!canSubmitNow) {
      setErrorMessage('Hồ sơ hiện tại đang chờ duyệt, bạn chưa thể nộp lại.')
      return
    }

    if (!identityCard) {
      setErrorMessage('Vui lòng chọn 1 tệp CCCD/CMND.')
      return
    }

    if (!supportingDocuments.length) {
      setErrorMessage('Vui lòng chọn ít nhất 1 tài liệu hỗ trợ.')
      return
    }

    setErrorMessage(null)
    setSuccessMessage(null)
    setIsSubmitting(true)

    try {
      if (import.meta.env.DEV) {
        console.info('[KYC] Bắt đầu gửi hồ sơ', {
          endpoint: kycSubmitEndpoint,
          identityCard: {
            name: identityCard.name,
            size: identityCard.size,
          },
          supportingDocumentCount: supportingDocuments.length,
        })
      }

      await submitKycDocument(accessToken, {
        identityCard,
        supportingDocuments,
      }, {
        timeoutMs: KYC_SUBMIT_TIMEOUT_MS,
      })

      setSuccessMessage('Đã gửi hồ sơ KYC thành công.')
      navigate('/lecturer/kyc-pending?submitted=1', { replace: true })
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('[KYC] Gửi hồ sơ thất bại', error)
      }

      if (isAbortError(error)) return
      if (error instanceof HttpError && error.status === 0) {
        if (isTimeoutHttpError(error)) {
          const readinessHint = await buildReadinessHint(readinessEndpoint)
          setErrorMessage(
            `Yêu cầu gửi hồ sơ đã quá thời gian chờ ${KYC_SUBMIT_TIMEOUT_MS / 1000} giây. ` +
            `${readinessHint}`,
          )
        } else {
          setErrorMessage(
            `Không thể kết nối đến máy chủ. Đang gửi tới ${kycSubmitEndpoint}. ` +
            `Hãy kiểm tra backend/API proxy và ${readinessEndpoint} rồi thử lại.`,
          )
        }
      } else {
        const baseMessage = getVietnameseErrorMessage(error, 'Không thể gửi hồ sơ KYC.')
        if (error instanceof HttpError && error.status > 0) {
          setErrorMessage(`${baseMessage} (HTTP ${error.status})`)
        } else {
          setErrorMessage(baseMessage)
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const rejectionReason = kycState?.application?.rejectionReason?.trim()

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>Nộp Hồ Sơ KYC Giảng Viên</h1>
        <p className={styles.description}>
          Xin chào {displayName}. Bạn chỉ có thể nộp hồ sơ khi chưa nộp hoặc hồ sơ trước đó bị từ chối.
        </p>

        <div className={styles.metaBox}>
          <div>
            <strong>Vai trò:</strong> GIẢNG VIÊN
          </div>
          <div>
            <strong>Tệp bắt buộc:</strong> 1 CCCD/CMND + 1..10 tài liệu hỗ trợ
          </div>
          <div>
            <strong>Giới hạn:</strong> mỗi tệp tối đa 5MB, chấp nhận JPG/PNG/WEBP/PDF
          </div>
          <div>
            <strong>Trạng thái hiện tại:</strong> {kycState?.status ?? 'CHƯA NỘP'}
          </div>
        </div>

        {isLoadingKycState ? <p className={styles.kycHint}>Đang kiểm tra trạng thái KYC...</p> : null}
        {kycState?.status === 'REJECTED' ? (
          <p className={styles.statusRejected}>
            Hồ sơ trước đó bị từ chối.{rejectionReason ? ` Lý do: ${rejectionReason}` : ''}
          </p>
        ) : null}
        {!isLoadingKycState && !canSubmitNow ? (
          <p className={styles.statusRejected}>Hồ sơ hiện tại đang chờ duyệt, bạn chưa thể nộp lại.</p>
        ) : null}
        {errorMessage ? <p className={styles.statusRejected}>{errorMessage}</p> : null}
        {successMessage ? <p className={styles.statusApproved}>{successMessage}</p> : null}

        <form className={styles.kycBox} onSubmit={handleSubmit}>
          <h2 className={styles.kycBoxTitle}>Tải hồ sơ lên</h2>

          <label className={styles.filterLabel} htmlFor="kyc-identity-card">
            CCCD/CMND (bắt buộc, 1 tệp)
          </label>
          <input
            id="kyc-identity-card"
            className={styles.hiddenFileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleIdentityCardChange}
            disabled={isSubmitting || isLoadingKycState || !canSubmitNow}
          />
          <label
            htmlFor="kyc-identity-card"
            className={`${styles.uploadTrigger} ${isSubmitting || isLoadingKycState || !canSubmitNow ? styles.uploadTriggerDisabled : ''}`}
          >
            Chọn CCCD/CMND
          </label>
          <p className={styles.selectedFileName}>
            {identityCard ? `${identityCard.name} (${formatFileSize(identityCard.size)})` : 'Chưa chọn tệp CCCD/CMND'}
          </p>

          <label className={styles.filterLabel} htmlFor="kyc-supporting-documents">
            Tài liệu hỗ trợ (bắt buộc, 1..10 tệp)
          </label>
          <input
            id="kyc-supporting-documents"
            className={styles.hiddenFileInput}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleSupportingDocumentsChange}
            disabled={isSubmitting || isLoadingKycState || !canSubmitNow}
          />
          <label
            htmlFor="kyc-supporting-documents"
            className={`${styles.uploadTrigger} ${isSubmitting || isLoadingKycState || !canSubmitNow ? styles.uploadTriggerDisabled : ''}`}
          >
            Thêm tài liệu hỗ trợ
          </label>
          <p className={styles.selectedFileName}>
            Đã chọn {supportingDocuments.length}/{MAX_SUPPORTING_DOCUMENTS} tệp hỗ trợ
          </p>

          {supportingDocuments.length ? (
            <div className={styles.previewGrid}>
              {supportingDocuments.map((file) => (
                <article key={toFileFingerprint(file)} className={styles.previewCard}>
                  <div className={styles.previewBody}>
                    <span className={styles.previewTitle}>{file.name}</span>
                    <span className={styles.previewFileName}>{formatFileSize(file.size)}</span>
                  </div>
                  <div className={styles.previewActionsRow}>
                    <button
                      type="button"
                      className={styles.removeFileButton}
                      onClick={() => removeSupportingFile(file)}
                      disabled={isSubmitting || isLoadingKycState || !canSubmitNow}
                    >
                      Xóa
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          <div className={styles.actions}>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                isLoadingKycState ||
                !canSubmitNow ||
                !identityCard ||
                !supportingDocuments.length
              }
            >
              {isSubmitting ? 'Đang gửi...' : 'Gửi KYC'}
            </Button>
            <Button variant="secondary" onClick={() => { void logout() }}>
              Đăng xuất
            </Button>
          </div>
        </form>

        <div className={styles.actions}>
          <Link to="/lecturer/kyc-pending">
            <Button variant="secondary">Xem trạng thái duyệt</Button>
          </Link>
          <Link to="/">
            <Button variant="secondary">Về trang chủ</Button>
          </Link>
        </div>
      </section>
    </main>
  )
}
