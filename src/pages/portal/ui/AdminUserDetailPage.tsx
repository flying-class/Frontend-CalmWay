import { useMemo, useState } from 'react'
import { BadgeCheck, Mail, Shield, UserRound } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import { changeAdminUserStatus, type UpdateAdminUserStatusInput } from '@features/admin-portal'
import { useAuth } from '@features/auth'

import styles from './AdminDashboardPage.module.css'

type UserLike = {
  id: string
  name: string
  email: string
  role: string
  status: 'Hoạt động' | 'Bị khóa'
  joinedAt: string
}

type Action = null | 'toggle-lock' | 'reset-password' | 'contact'

const COURSE_HISTORY = [
  { course: 'Lập trình Web cơ bản', role: 'Học sinh', status: 'Hoàn thành', date: '2023-03-20' },
  { course: 'Thiết kế UI/UX nâng cao', role: 'Học sinh', status: 'Đang học', date: '2023-05-10' },
  { course: 'Kỹ năng giao tiếp hiệu quả', role: 'Giáo viên', status: 'Đang dạy', date: '2023-06-01' },
]

const REPORT_HISTORY = [
  { id: 'COM001', type: 'Hành vi không phù hợp', content: 'Người dùng đã dùng ngôn ngữ không phù hợp.', status: 'Đã giải quyết', date: '2023-04-10' },
  { id: 'COM002', type: 'Vi phạm bản quyền', content: 'Đăng tải tài liệu có bản quyền không phép.', status: 'Đang xử lý', date: '2023-07-22' },
]

export function AdminUserDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [note, setNote] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<Action>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const user = useMemo<UserLike>(() => {
    const fromState = (location.state as { user?: UserLike } | null)?.user
    if (fromState) return fromState

    return {
      id: id ?? 'U001',
      name: 'Nguyễn Văn A',
      email: 'nguyena@example.com',
      role: 'Học sinh',
      status: 'Hoạt động',
      joinedAt: '2023-01-15',
    }
  }, [id, location.state])

  const statusBadgeClass = user.status === 'Hoạt động' ? styles.badgeActive : styles.badgeBanned

  const confirmTitle =
    pendingAction === 'toggle-lock'
      ? user.status === 'Hoạt động'
        ? 'Xác nhận khóa tài khoản'
        : 'Xác nhận mở khóa tài khoản'
      : pendingAction === 'reset-password'
        ? 'Xác nhận đặt lại mật khẩu'
        : pendingAction === 'contact'
          ? 'Xác nhận liên hệ trực tiếp'
          : ''

  const confirmText =
    pendingAction === 'toggle-lock'
      ? user.status === 'Hoạt động'
        ? `Bạn có chắc muốn khóa tài khoản ${user.name}?`
        : `Bạn có chắc muốn mở khóa tài khoản ${user.name}?`
      : pendingAction === 'reset-password'
        ? `Gửi thao tác đặt lại mật khẩu cho ${user.email}?`
        : pendingAction === 'contact'
          ? `Mở liên hệ trực tiếp với ${user.name}?`
          : ''

  const onConfirmAction = async () => {
    if (!pendingAction) return

    if (pendingAction === 'toggle-lock') {
      if (!accessToken) {
        setMessage('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
        setPendingAction(null)
        return
      }

      const payload: UpdateAdminUserStatusInput = {
        isActive: user.status !== 'Hoạt động',
      }

      if (user.status === 'Hoạt động') payload.reason = 'Khóa theo thao tác quản trị viên'

      setIsSubmitting(true)
      try {
        await changeAdminUserStatus(accessToken, user.id, payload)
        setMessage(user.status === 'Hoạt động' ? 'Đã khóa tài khoản thành công.' : 'Đã mở khóa tài khoản thành công.')
      } catch {
        setMessage('Không thể cập nhật trạng thái tài khoản.')
      } finally {
        setIsSubmitting(false)
      }
    }

    if (pendingAction === 'reset-password') {
      setMessage('Đã ghi nhận thao tác đặt lại mật khẩu.')
    }

    if (pendingAction === 'contact') {
      setMessage('Đã mở liên hệ trực tiếp.')
    }

    setPendingAction(null)
  }

  return (
    <section className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <div className={styles.userHeroLeft}>
          <p className={styles.metaSub}><Link to="/admin/users">Quản lý người dùng</Link> / Hồ sơ chi tiết</p>
          <div className={styles.userHeroProfile}>
            <div className={styles.userAvatar}>
              <UserRound size={34} />
            </div>
            <div>
              <h2 className={styles.sectionTitle}>{user.name}</h2>
              <div className={styles.userHeroMeta}>
                <span className={styles.userMetaPill}><Mail size={13} /> {user.email}</span>
                <span className={styles.userMetaPill}><Shield size={13} /> {user.role}</span>
                <span className={`${styles.userMetaPill} ${statusBadgeClass}`}><BadgeCheck size={13} /> {user.status}</span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.inlineActions}>
          <button type="button" className={styles.secondaryTiny} onClick={() => setPendingAction('toggle-lock')}>
            {user.status === 'Hoạt động' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
          </button>
          <button type="button" className={styles.secondaryTiny} onClick={() => setPendingAction('reset-password')}>Đặt lại mật khẩu</button>
          <button type="button" className={styles.secondaryTiny} onClick={() => setPendingAction('contact')}>Liên hệ trực tiếp</button>
        </div>
      </div>

      {message ? <p className={styles.metaNote}>{message}</p> : null}

      <article className={styles.detailCard}>
        <h3 className={styles.sectionTitle}>Thông tin cá nhân</h3>
        <div className={styles.detailGridDetail}>
          <div className={styles.detailItem}><span className={styles.detailLabel}>Họ và tên</span><strong>{user.name}</strong></div>
          <div className={styles.detailItem}><span className={styles.detailLabel}>Email</span><strong>{user.email}</strong></div>
          <div className={styles.detailItem}><span className={styles.detailLabel}>Vai trò</span><strong>{user.role}</strong></div>
          <div className={styles.detailItem}><span className={styles.detailLabel}>Trạng thái</span><strong>{user.status}</strong></div>
          <div className={styles.detailItem}><span className={styles.detailLabel}>Ngày đăng ký</span><strong>{user.joinedAt}</strong></div>
          <div className={styles.detailItem}><span className={styles.detailLabel}>ID</span><strong>{user.id}</strong></div>
        </div>
      </article>

      <article className={styles.sectionCard}>
        <h3 className={styles.sectionTitle}>Khóa học đã tham gia/dạy</h3>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tên khóa học</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày</th>
              </tr>
            </thead>
            <tbody>
              {COURSE_HISTORY.map((row) => (
                <tr key={`${row.course}-${row.date}`}>
                  <td>{row.course}</td>
                  <td><span className={styles.userMetaPill}>{row.role}</span></td>
                  <td><span className={styles.userMetaPill}>{row.status}</span></td>
                  <td>{row.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className={styles.sectionCard}>
        <h3 className={styles.sectionTitle}>Ghi chú quản trị viên</h3>
        <textarea
          className={styles.noteInput}
          rows={5}
          placeholder="Thêm ghi chú của quản trị viên về người dùng này..."
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className={styles.inlineActions}>
          <button type="button" className={styles.secondaryTiny} onClick={() => setMessage('Đã lưu ghi chú.')}>Lưu ghi chú</button>
          <button type="button" className={styles.pageButton} onClick={() => navigate('/admin/users')}>Quay lại</button>
        </div>
      </article>

      <article className={styles.sectionCard}>
        <h3 className={styles.sectionTitle}>Lịch sử khiếu nại/báo cáo</h3>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID báo cáo</th>
                <th>Loại</th>
                <th>Nội dung</th>
                <th>Trạng thái</th>
                <th>Ngày</th>
              </tr>
            </thead>
            <tbody>
              {REPORT_HISTORY.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td>{row.type}</td>
                  <td>{row.content}</td>
                  <td><span className={styles.userMetaPill}>{row.status}</span></td>
                  <td>{row.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      {pendingAction ? (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label="Xác nhận hành động">
          <div className={styles.modal}>
            <h3 className={styles.modalTitle}>{confirmTitle}</h3>
            <p className={styles.modalText}>{confirmText}</p>
            <div className={styles.modalActions}>
              <button type="button" className={styles.pageButton} onClick={() => setPendingAction(null)}>Hủy</button>
              <button type="button" className={styles.secondaryTiny} onClick={onConfirmAction} disabled={isSubmitting}>
                {isSubmitting ? 'Đang xử lý...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
