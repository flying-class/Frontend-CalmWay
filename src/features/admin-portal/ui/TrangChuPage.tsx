import {
  Bell,
  ChevronDown,
  CircleEllipsis,
  CreditCard,
  FileSearch,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react'

import styles from './TrangChuPage.module.css'

const records = [
  { id: 'CNT-00123', type: 'Trò chuyện', flagged: true, violation: 'Ngôn ngữ thô tục', score: '92%', time: '2023-10-26 14:30' },
  { id: 'CNT-00124', type: 'Bình luận', flagged: false, violation: 'Không vi phạm', score: '10%', time: '2023-10-26 14:28' },
  { id: 'CNT-00125', type: 'Trò chuyện', flagged: true, violation: 'Bắt nạt', score: '88%', time: '2023-10-26 14:25' },
  { id: 'CNT-00126', type: 'Bình luận', flagged: true, violation: 'Nội dung người lớn', score: '75%', time: '2023-10-26 14:20' },
  { id: 'CNT-00127', type: 'Trò chuyện', flagged: false, violation: 'Không vi phạm', score: '5%', time: '2023-10-26 14:15' },
  { id: 'CNT-00128', type: 'Bình luận', flagged: true, violation: 'Phân biệt đối xử', score: '95%', time: '2023-10-26 14:10' },
]

export function TrangChuPage() {
  return (
    <main className={styles.container}>
      <header className={styles.topBar}>
        <p className={styles.topTitle}>Cổng Quản Trị E-Learning</p>
        <div className={styles.topActions}>
          <label className={styles.searchWrap}>
            <Search size={16} />
            <input className={styles.search} placeholder="Tìm kiếm..." />
          </label>
          <button type="button" className={styles.iconButton} aria-label="Thông báo">
            <Bell size={17} />
          </button>
          <div className={styles.avatarWrap}>
            <img src="https://i.pravatar.cc/64?img=15" alt="Admin avatar" className={styles.avatar} />
            <span className={styles.onlineDot} />
          </div>
        </div>
      </header>

      <aside className={styles.sidebar}>
        <div className={styles.brandRow}>
          <div className={styles.brandIcon}><Shield size={16} /></div>
          <span>Cổng Quản Trị E-Learning</span>
        </div>

        <nav className={styles.menu}>
          <a href="#dashboard"><LayoutDashboard size={18} />Bảng điều khiển</a>
          <a href="#teacher"><UserRound size={18} />Quản lý giáo viên</a>
          <a href="#user"><Users size={18} />Quản lý người dùng</a>
          <a href="#moderation" className={styles.active}><FileText size={18} />Kiểm duyệt nội dung</a>
          <a href="#finance"><CreditCard size={18} />Tài chính</a>
          <a href="#settings"><Settings size={18} />Cài đặt hệ thống</a>
          <a href="#logs"><FileText size={18} />Nhật ký kiểm toán</a>
        </nav>

        <button type="button" className={styles.logout}>
          <LogOut size={17} />
          Đăng xuất
        </button>
      </aside>

      <section className={styles.content}>
        <h1>Nhật ký kiểm duyệt AI</h1>

        <div className={styles.filters}>
          <label className={styles.fieldIcon}>
            <Search size={16} />
            <input className={styles.field} placeholder="Tìm kiếm theo ID Nội dung" />
          </label>
          <label className={styles.fieldIcon}>
            <UserRound size={16} />
            <input className={styles.field} placeholder="Tìm kiếm theo Người dùng" />
          </label>
          <button type="button" className={styles.selectLike}>
            <FileText size={15} />
            Loại nội dung
            <ChevronDown size={16} />
          </button>
          <button type="button" className={styles.selectLike}>
            <ShieldCheck size={15} />
            Kết quả quét
            <ChevronDown size={16} />
          </button>
          <button type="button" className={styles.selectLike}>
            <FileSearch size={15} />
            Loại vi phạm
            <ChevronDown size={16} />
          </button>
        </div>

        <article className={styles.tableCard}>
          <h2>Bản ghi kiểm duyệt</h2>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID Nội dung</th>
                <th>Loại Nội dung</th>
                <th>Kết quả quét</th>
                <th>Loại Vi phạm</th>
                <th>Điểm Độ tin cậy</th>
                <th>Thời gian</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {records.map((row) => (
                <tr key={row.id}>
                  <td className={styles.idCell}>{row.id.slice(0, 8)}<br />{row.id.slice(8)}</td>
                  <td>
                    <span className={styles.typeBadge}>
                      <MessageSquareText size={13} />
                      {row.type}
                    </span>
                  </td>
                  <td>
                    <span className={row.flagged ? styles.riskBadge : styles.safeBadge}>
                      {row.flagged ? 'Bị gắn cờ' : 'An toàn'}
                    </span>
                  </td>
                  <td>{row.violation}</td>
                  <td className={styles.scoreCell}>{row.score}</td>
                  <td>{row.time.split(' ')[0]}<br />{row.time.split(' ')[1]}</td>
                  <td className={styles.actionCell}>
                    <a href="#context">Xem ngữ cảnh</a>
                    <button type="button" className={styles.moreBtn} aria-label="Thêm thao tác">
                      <CircleEllipsis size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      </section>

      <footer className={styles.bottomBar}>© 2026 Cổng Quản Trị E-Learning. Bảo lưu mọi quyền.</footer>
    </main>
  )
}


