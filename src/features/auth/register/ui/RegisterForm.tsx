import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { useRegister } from '../model/useRegister'
import type { RegisterRole } from '../../model'
import styles from './RegisterForm.module.css'

type RegisterFormProps = {
  title: string
  subtitle: string
  initialRole?: RegisterRole
}

const REGISTER_ROLE_OPTIONS: Array<{ value: RegisterRole; label: string }> = [
  { value: 'STUDENT', label: 'Học viên' },
  { value: 'LECTURER', label: 'Giảng viên' },
]

export function RegisterForm({ title, subtitle, initialRole = 'STUDENT' }: RegisterFormProps) {
  const { isSubmitting, errorMessage, onRegister } = useRegister()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<RegisterRole>(initialRole)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)

    if (password !== confirmPassword) {
      setLocalError('Mật khẩu xác nhận không trùng khớp.')
      return
    }

    if (!acceptedTerms) {
      setLocalError('Vui lòng đồng ý điều khoản sử dụng trước khi đăng ký.')
      return
    }

    await onRegister({
      fullName,
      email,
      password,
      role,
    })
  }

  return (
    <section className={styles.page}>
      <header className={styles.topbar}>
        <div className={styles.brand}>FlyingClass</div>
        <nav className={styles.nav}>
          <Link to="/">Trang chủ</Link>
          <a href="#gioi-thieu">Giới thiệu</a>
        </nav>
        <div className={styles.authLinks}>
          <Link to="/login">Đăng nhập</Link>
          <span>Đăng ký</span>
        </div>
      </header>

      <main className={styles.content}>
        <p className={styles.back}>Quay lại chọn vai trò</p>
        <div className={styles.steps}>
          <span>1 Loại tài khoản</span>
          <span className={styles.stepActive}>2 Thông tin cá nhân</span>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHead}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.subtitle}>{subtitle}</p>
          </div>

          {localError ? <p className={styles.error}>{localError}</p> : null}
          {errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}

          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.field}>
              <span>Họ và tên *</span>
              <input required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Nguyễn Văn A" />
            </label>

            <label className={styles.field}>
              <span>Địa chỉ Email *</span>
              <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vi-du@email.com" />
            </label>

            <label className={styles.field}>
              <span>Vai trò tài khoản *</span>
              <select value={role} onChange={(event) => setRole(event.target.value as RegisterRole)}>
                {REGISTER_ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <div className={styles.row2}>
              <label className={styles.field}>
                <span>Mật khẩu *</span>
                <input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} />
              </label>
              <label className={styles.field}>
                <span>Xác nhận mật khẩu *</span>
                <input required type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} />
              </label>
            </div>

            <label className={styles.terms}>
              <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
              Tôi đồng ý với Điều khoản sử dụng và Chính sách bảo mật.
            </label>

            <button className={styles.submit} type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}
            </button>
          </form>

          <p className={styles.footerText}>
            Đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link>
          </p>
        </div>
      </main>
    </section>
  )
}
