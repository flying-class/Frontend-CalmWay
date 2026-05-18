import styles from './LoginForm.module.css'

import { useState, type FormEvent } from 'react'
import { Lock, Mail, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { writeAuthSession } from '../../model/storage'
import { useLogin } from '../model/useLogin'

export function LoginForm() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const navigate = useNavigate()
  const { isSubmitting, errorMessage, successMessage, clearFeedback, submitLogin, submitRegister } = useLogin()
  const canUseDevAdmin = import.meta.env.DEV

  const handleDevAdminLogin = () => {
    writeAuthSession({
      accessToken: 'dev-admin-token',
      user: {
        id: 'dev-admin',
        email: 'admin@flyingclass.dev',
        fullName: 'Dev Admin',
        role: 'ADMIN',
      },
    })
    navigate('/admin/kyc', { replace: true })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)

    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '').trim()

    if (mode === 'login') {
      submitLogin({ email, password }).then((ok) => {
        if (ok) navigate('/')
      })
      return
    }

    const fullName = String(formData.get('fullName') ?? '').trim()
    const confirmPassword = String(formData.get('confirmPassword') ?? '').trim()

    if (password !== confirmPassword) {
      window.alert('Mật khẩu xác nhận không khớp')
      return
    }

    submitRegister({ email, password, fullName }).then((ok) => {
      if (!ok) return
      setMode('login')
      form.reset()
    })
  }

  const isLogin = mode === 'login'

  return (
    <div className={styles.page}>
      <div className={styles.backgroundGlow} />

      <section className={styles.layout}>
        <aside className={styles.introPanel}>
          <p className={styles.kicker}>Student Dashboard</p>
          <h1 className={styles.title}>Chào mừng bạn quay lại lớp học</h1>
          <p className={styles.subtitle}>
            Quản lý tiến độ, lớp học và bài tập trên cùng một giao diện quen thuộc.
          </p>

          <ul className={styles.bullets}>
            <li>Theo dõi điểm số theo từng môn</li>
            <li>Nhận thông báo bài tập mới mỗi ngày</li>
            <li>Tối ưu lộ trình học theo mục tiêu cá nhân</li>
          </ul>
        </aside>

        <article className={styles.formCard}>
          <div className={styles.tabRow}>
            <button
              type="button"
              className={`${styles.tabButton} ${isLogin ? styles.tabActive : ''}`}
              onClick={() => {
                clearFeedback()
                setMode('login')
              }}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              className={`${styles.tabButton} ${!isLogin ? styles.tabActive : ''}`}
              onClick={() => {
                clearFeedback()
                setMode('register')
              }}
            >
              Đăng ký
            </button>
          </div>

          <h2 className={styles.cardTitle}>{isLogin ? 'Đăng nhập tài khoản' : 'Tạo tài khoản mới'}</h2>
          <p className={styles.cardDescription}>
            {isLogin
              ? 'Nhập thông tin để tiếp tục học tập.'
              : 'Điền thông tin để bắt đầu sử dụng hệ thống.'}
          </p>

          {errorMessage && <p className={styles.errorText}>{errorMessage}</p>}
          {successMessage && <p className={styles.successText}>{successMessage}</p>}

          <form className={styles.form} onSubmit={handleSubmit}>
            {!isLogin && (
              <label className={styles.field}>
                <span>Họ và tên</span>
                <div className={styles.inputWrap}>
                  <User size={16} />
                  <input type="text" name="fullName" placeholder="Nguyễn Văn A" required />
                </div>
              </label>
            )}

            <label className={styles.field}>
              <span>Email</span>
              <div className={styles.inputWrap}>
                <Mail size={16} />
                <input type="email" name="email" placeholder="student@example.com" required disabled={isSubmitting} />
              </div>
            </label>

            <label className={styles.field}>
              <span>Mật khẩu</span>
              <div className={styles.inputWrap}>
                <Lock size={16} />
                <input
                  type="password"
                  name="password"
                  placeholder="••••••"
                  minLength={6}
                  required
                  disabled={isSubmitting}
                />
              </div>
            </label>

            {!isLogin && (
              <label className={styles.field}>
                <span>Xác nhận mật khẩu</span>
                <div className={styles.inputWrap}>
                  <Lock size={16} />
                  <input
                    type="password"
                    name="confirmPassword"
                    placeholder="••••••"
                    minLength={6}
                    required
                    disabled={isSubmitting}
                  />
                </div>
              </label>
            )}

            <button className={styles.submitButton} type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang xử lý...' : isLogin ? 'Vào bảng điều khiển' : 'Tạo tài khoản'}
            </button>
          </form>

          {canUseDevAdmin && (
            <button type="button" className={styles.devAdminButton} onClick={handleDevAdminLogin}>
              Vào cổng admin dev
            </button>
          )}
        </article>
      </section>
    </div>
  )
}
