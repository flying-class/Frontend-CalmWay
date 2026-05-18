import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { resetPasswordRequest } from '@features/auth'
import { getVietnameseErrorMessage } from '@shared/lib/errorMessage'
import { Button } from '@shared/ui/Button'

import styles from './ResetPasswordPage.module.css'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = useMemo(() => searchParams.get('token')?.trim() ?? '', [searchParams])

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!token) {
      setErrorMessage('Thiếu token đặt lại mật khẩu trong URL.')
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không trùng khớp.')
      return
    }

    setErrorMessage(null)
    setSuccessMessage(null)
    setIsSubmitting(true)

    try {
      const payload = await resetPasswordRequest({
        token,
        newPassword,
      })

      const message =
        typeof payload === 'object' && payload !== null && 'message' in payload && typeof payload.message === 'string'
          ? payload.message
          : 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập lại.'

      setSuccessMessage(message)
    } catch (error) {
      setErrorMessage(getVietnameseErrorMessage(error, 'Không thể đặt lại mật khẩu.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>Đặt Lại Mật Khẩu</h1>
        <p className={styles.subtitle}>Nhập mật khẩu mới cho tài khoản của bạn.</p>

        {!token ? <p className={styles.error}>Liên kết đặt lại mật khẩu không hợp lệ hoặc thiếu token.</p> : null}
        {errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}
        {successMessage ? <p className={styles.notice}>{successMessage}</p> : null}

        {!successMessage ? (
          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.field}>
              <span>Mật khẩu mới</span>
              <input
                required
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Nhập mật khẩu mới"
                minLength={8}
              />
            </label>

            <label className={styles.field}>
              <span>Xác nhận mật khẩu</span>
              <input
                required
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Nhập lại mật khẩu"
                minLength={8}
              />
            </label>

            <Button type="submit" fullWidth disabled={isSubmitting || !token}>
              {isSubmitting ? 'Đang cập nhật...' : 'Đặt Lại Mật Khẩu'}
            </Button>
          </form>
        ) : null}

        <p className={styles.footerText}>
          <Link to="/login">Quay lại đăng nhập</Link>
        </p>
      </section>
    </main>
  )
}
