import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { forgotPasswordRequest } from '@features/auth'
import { getVietnameseErrorMessage } from '@shared/lib/errorMessage'
import { Button } from '@shared/ui/Button'

import styles from './ForgotPasswordPage.module.css'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)
    setIsSubmitting(true)

    try {
      const payload = await forgotPasswordRequest({
        email: email.trim(),
      })

      const message =
        typeof payload === 'object' && payload !== null && 'message' in payload && typeof payload.message === 'string'
          ? payload.message
          : 'Nếu tài khoản tồn tại, chúng tôi đã gửi email đặt lại mật khẩu.'

      setSuccessMessage(message)
    } catch (error) {
      setErrorMessage(getVietnameseErrorMessage(error, 'Không thể gửi yêu cầu quên mật khẩu.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1 className={styles.title}>Quên Mật Khẩu</h1>
        <p className={styles.subtitle}>Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.</p>

        {errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}
        {successMessage ? <p className={styles.notice}>{successMessage}</p> : null}

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>
            <span>Email</span>
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ban@example.com"
            />
          </label>

          <Button type="submit" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Đang gửi...' : 'Gửi Yêu Cầu'}
          </Button>
        </form>

        <p className={styles.footerText}>
          Đã nhớ mật khẩu? <Link to="/login">Quay lại đăng nhập</Link>
        </p>
      </section>
    </main>
  )
}
