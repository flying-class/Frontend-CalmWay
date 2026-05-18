import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'

import { getHomePathForUser, getLecturerKycMe, getRoleFromUser, type LecturerKycMeResponseDto, useAuth } from '@features/auth'
import { getVietnameseErrorMessage } from '@shared/lib/errorMessage'
import { Button } from '@shared/ui/Button'
import { pickFirstString } from '@shared/lib/pick'

import styles from './PortalPage.module.css'

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException && error.name === 'AbortError'
  ) || (
    !!error &&
    typeof error === 'object' &&
    'name' in error &&
    (error as { name?: string }).name === 'AbortError'
  )
}

export function LecturerKycPendingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { session, logout } = useAuth()

  const accessToken = session?.accessToken
  const userRole = getRoleFromUser(session?.user)
  const fallbackHomePath = getHomePathForUser(session?.user)
  const displayName = pickFirstString(session?.user, ['fullName', 'name']) ?? 'Giảng viên'

  const [kycState, setKycState] = useState<LecturerKycMeResponseDto | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const submittedNotice = useMemo(() => {
    return searchParams.get('submitted') === '1'
      ? 'Hồ sơ KYC đã được gửi thành công. Hệ thống đang chờ quản trị viên xét duyệt.'
      : null
  }, [searchParams])

  useEffect(() => {
    if (!accessToken || userRole !== 'LECTURER') {
      setIsLoading(false)
      return
    }

    const controller = new AbortController()

    const run = async () => {
      setIsLoading(true)
      try {
        const snapshot = await getLecturerKycMe(accessToken, controller.signal)

        if (snapshot.canAccessDashboard || snapshot.status === 'APPROVED') {
          navigate('/instructor/dashboard', { replace: true })
          return
        }

        // Chưa nộp hoặc đã bị từ chối thì quay về trang nộp hồ sơ.
        if (!snapshot.submitted || snapshot.status === 'REJECTED' || snapshot.requiresKycSubmission || snapshot.canResubmit) {
          navigate('/lecturer/kyc-submit', { replace: true })
          return
        }

        setKycState(snapshot)
      } catch (error) {
        if (isAbortError(error)) return
        setErrorMessage(getVietnameseErrorMessage(error, 'Không thể tải trạng thái KYC hiện tại.'))
      } finally {
        setIsLoading(false)
      }
    }

    void run()

    return () => controller.abort()
  }, [accessToken, navigate, userRole])

  if (userRole && userRole !== 'LECTURER') {
    return <Navigate to={fallbackHomePath ?? '/dashboard'} replace />
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>Hồ Sơ KYC Đang Chờ Duyệt</h1>
        <p className={styles.description}>
          Xin chào {displayName}. Tài khoản giảng viên của bạn đang ở trạng thái chờ xét duyệt KYC.
        </p>

        <div className={styles.metaBox}>
          <div>
            <strong>Trạng thái:</strong> {kycState?.status ?? 'PENDING'}
          </div>
          <div>
            <strong>Quyền truy cập dashboard:</strong> Chưa mở
          </div>
          <div>
            <strong>Lưu ý:</strong> Khi hồ sơ được duyệt, bạn sẽ được vào dashboard giảng viên.
          </div>
        </div>

        {isLoading ? <p className={styles.kycHint}>Đang cập nhật trạng thái KYC...</p> : null}
        {submittedNotice ? <p className={styles.statusApproved}>{submittedNotice}</p> : null}
        {errorMessage ? <p className={styles.statusRejected}>{errorMessage}</p> : null}

        <div className={styles.actions}>
          <Link to="/">
            <Button variant="secondary">Về trang chủ</Button>
          </Link>
          <Button onClick={() => { void logout() }}>Đăng xuất</Button>
        </div>
      </section>
    </main>
  )
}
