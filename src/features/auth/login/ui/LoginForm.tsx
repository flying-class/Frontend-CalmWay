import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { Button } from '@shared/ui/Button'

import { useLogin } from '../model/useLogin'
import styles from './LoginForm.module.css'

export function LoginForm() {
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { isSubmitting, errorMessage, onLogin } = useLogin()

  const registerNotice = useMemo(() => {
    if (searchParams.get('registered') !== '1') return null
    return 'Tạo tài khoản thành công. Vui lòng kiểm tra email và đăng nhập để tiếp tục.'
  }, [searchParams])

  const verifyStatus = searchParams.get('verified')
  const verifyNotice = useMemo(() => {
    if (verifyStatus === 'success') {
      return {
        type: 'success' as const,
        message: 'Email đã được xác thực thành công. Bạn có thể đăng nhập ngay.',
      }
    }

    if (verifyStatus === 'error') {
      const reason = searchParams.get('reason')
      const reasonText = reason ? ` (${reason})` : ''

      return {
        type: 'error' as const,
        message: `Liên kết xác thực không hợp lệ hoặc đã hết hạn${reasonText}.`,
      }
    }

    return null
  }, [searchParams, verifyStatus])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onLogin({
      email: email.trim(),
      password,
    })
  }

  return (
    <section className={styles.wrapper}>
      <div className={styles.card}>
        <h1 className={styles.title}>Đăng Nhập</h1>
        <p className={styles.subtitle}>Sử dụng tài khoản Flying Class để tiếp tục.</p>

        {registerNotice ? <p className={styles.notice}>{registerNotice}</p> : null}
        {verifyNotice && verifyNotice.type === 'success' ? <p className={styles.notice}>{verifyNotice.message}</p> : null}
        {verifyNotice && verifyNotice.type === 'error' ? <p className={styles.error}>{verifyNotice.message}</p> : null}
        {errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>
            <span>Email</span>
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="ban@example.com"
            />
          </label>

          <label className={styles.field}>
            <span>Mật khẩu</span>
            <input
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
            />
          </label>

          <Button type="submit" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Đang đăng nhập...' : 'Đăng Nhập'}
          </Button>
        </form>

        <p className={styles.footerText}>
          <Link to="/forgot-password">Quên mật khẩu?</Link>
        </p>

        <p className={styles.footerText}>
          Chưa có tài khoản? <Link to="/register">Tạo tài khoản</Link>
        </p>
      </div>
    </section>
  )
}
