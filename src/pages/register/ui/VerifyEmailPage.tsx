import { useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { getVerifyEmailBackendUrl } from '@features/auth'
import { Button } from '@shared/ui/Button'

import styles from './VerifyEmailPage.module.css'

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = useMemo(() => searchParams.get('token')?.trim() ?? '', [searchParams])

  const redirectUrl = useMemo(() => {
    if (!token) return ''

    try {
      return getVerifyEmailBackendUrl(token)
    } catch {
      return ''
    }
  }, [token])

  const hasValidRedirect = !!token && !!redirectUrl

  useEffect(() => {
    if (!hasValidRedirect) return
    window.location.replace(redirectUrl)
  }, [hasValidRedirect, redirectUrl])

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        {hasValidRedirect ? (
          <>
            <div className={styles.spinner} aria-hidden="true" />
            <h1 className={styles.title}>Đang chuyển bạn đến trang xác thực email...</h1>
          </>
        ) : (
          <>
            <h1 className={styles.title}>Liên kết xác thực email không hợp lệ.</h1>
            <div className={styles.actions}>
              <Link to="/login">
                <Button fullWidth>Quay lại đăng nhập</Button>
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  )
}
