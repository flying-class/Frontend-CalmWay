import { Link } from 'react-router-dom'

import styles from './RegisterChoicePage.module.css'

export function RegisterChoicePage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>FlyingClass</div>
        <nav className={styles.nav}>
          <Link to="/">Trang chủ</Link>
          <a href="#">Giới thiệu</a>
        </nav>
        <div className={styles.authActions}>
          <Link to="/login" className={styles.login}>Đăng nhập</Link>
          <span className={styles.signup}>Đăng ký</span>
        </div>
      </header>

      <section className={styles.hero}>
        <h1>Chào mừng bạn đến với <span>FlyingClass</span></h1>
        <p>Hãy chọn vai trò phù hợp nhất với mục tiêu của bạn để chúng tôi có thể cá nhân hóa trải nghiệm ngay từ đầu.</p>
      </section>

      <section className={styles.roles}>
        <article className={styles.card}>
          <h2>Tôi là Học sinh</h2>
          <ul>
            <li>Tiếp cận kho học liệu phong phú</li>
            <li>Kết nối với giáo viên uy tín</li>
            <li>Theo dõi tiến độ học tập cá nhân</li>
            <li>Tham gia cộng đồng học tập sôi nổi</li>
          </ul>
          <Link to="/register/student" className={styles.primaryBtn}>Bắt đầu đăng ký</Link>
        </article>

        <article className={styles.card}>
          <h2>Tôi là Giáo viên</h2>
          <ul>
            <li>Xây dựng và quản lý khóa học</li>
            <li>Công cụ giảng dạy hiện đại</li>
            <li>Tiếp cận hàng ngàn học sinh</li>
            <li>Quản lý thu nhập minh bạch</li>
          </ul>
          <Link to="/register/teacher" className={styles.secondaryBtn}>Bắt đầu đăng ký</Link>
        </article>
      </section>

      <p className={styles.loginHint}>Bạn đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link></p>
    </main>
  )
}
