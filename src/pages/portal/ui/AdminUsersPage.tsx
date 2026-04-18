import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import styles from './AdminDashboardPage.module.css'

type UserRow = {
  id: string
  name: string
  email: string
  role: 'Học sinh' | 'Giáo viên' | 'Quản trị viên'
  status: 'Hoạt động' | 'Bị khóa'
  joinedAt: string
}

type ActionType = 'view' | 'toggle-lock' | 'message' | 'delete'
type PendingAction = {
  type: ActionType
  user: UserRow
}

const USER_ROWS: UserRow[] = [
  { id: 'U001', name: 'Nguyễn Văn A', email: 'nguyena@example.com', role: 'Học sinh', status: 'Hoạt động', joinedAt: '01/01/2023' },
  { id: 'U002', name: 'Trần Thị B', email: 'tranb@example.com', role: 'Giáo viên', status: 'Hoạt động', joinedAt: '15/02/2023' },
  { id: 'U003', name: 'Lê Văn C', email: 'lec@example.com', role: 'Học sinh', status: 'Bị khóa', joinedAt: '10/03/2023' },
  { id: 'U004', name: 'Phạm Thu D', email: 'phamd@example.com', role: 'Giáo viên', status: 'Hoạt động', joinedAt: '20/04/2023' },
  { id: 'U005', name: 'Hoàng Minh E', email: 'hoange@example.com', role: 'Quản trị viên', status: 'Hoạt động', joinedAt: '05/05/2023' },
]

export function AdminUsersPage() {
  const navigate = useNavigate()
  const [rows, setRows] = useState<UserRow[]>(USER_ROWS)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'Tất cả' | UserRow['role']>('Tất cả')
  const [statusFilter, setStatusFilter] = useState<'Tất cả' | UserRow['status']>('Tất cả')
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)

  const filteredRows = useMemo(() => {
    return rows.filter((item) => {
      const q = query.trim().toLowerCase()
      const matchQuery = !q || item.name.toLowerCase().includes(q) || item.email.toLowerCase().includes(q)
      const matchRole = roleFilter === 'Tất cả' || item.role === roleFilter
      const matchStatus = statusFilter === 'Tất cả' || item.status === statusFilter
      return matchQuery && matchRole && matchStatus
    })
  }, [query, roleFilter, rows, statusFilter])

  const handleView = (item: UserRow) => {
    navigate(`/admin/users/${encodeURIComponent(item.id)}`, {
      state: { user: item },
    })
  }

  const handleToggleLock = (item: UserRow) => {
    setActionMessage(item.status === 'Hoạt động' ? `Đã khóa tài khoản: ${item.name}.` : `Đã mở khóa tài khoản: ${item.name}.`)
    setRows((current) => current.map((row) => (row.id === item.id ? { ...row, status: row.status === 'Hoạt động' ? 'Bị khóa' : 'Hoạt động' } : row)))
  }

  const handleMessage = (item: UserRow) => {
    setActionMessage(`Đã mở khung nhắn tin với: ${item.name}.`)
  }

  const handleDelete = (item: UserRow) => {
    setRows((current) => current.filter((row) => row.id !== item.id))
    setActionMessage(`Đã xóa người dùng: ${item.name}.`)
  }

  const openConfirm = (type: ActionType, user: UserRow) => setPendingAction({ type, user })
  const closeConfirm = () => setPendingAction(null)

  const confirmAction = () => {
    if (!pendingAction) return
    if (pendingAction.type === 'view') handleView(pendingAction.user)
    if (pendingAction.type === 'toggle-lock') handleToggleLock(pendingAction.user)
    if (pendingAction.type === 'message') handleMessage(pendingAction.user)
    if (pendingAction.type === 'delete') handleDelete(pendingAction.user)
    closeConfirm()
  }

  const confirmTitle =
    pendingAction?.type === 'delete'
      ? 'Xác nhận xóa người dùng'
      : pendingAction?.type === 'toggle-lock'
        ? pendingAction.user.status === 'Hoạt động'
          ? 'Xác nhận khóa tài khoản'
          : 'Xác nhận mở khóa tài khoản'
        : pendingAction?.type === 'message'
          ? 'Xác nhận mở nhắn tin'
          : pendingAction?.type === 'view'
            ? 'Xác nhận mở hồ sơ'
            : ''

  const confirmDescription =
    pendingAction?.type === 'delete'
      ? `Bạn có chắc muốn xóa người dùng ${pendingAction.user.name}?`
      : pendingAction?.type === 'toggle-lock'
        ? pendingAction.user.status === 'Hoạt động'
          ? `Bạn có chắc muốn khóa tài khoản ${pendingAction.user.name}?`
          : `Bạn có chắc muốn mở khóa tài khoản ${pendingAction.user.name}?`
        : pendingAction?.type === 'message'
          ? `Mở khung nhắn tin với ${pendingAction.user.name}?`
          : pendingAction?.type === 'view'
            ? `Mở hồ sơ chi tiết của ${pendingAction.user.name}?`
            : ''

  return (
    <section className={styles.sectionCard}>
      <div className={styles.filterPanel}>
        <input className={styles.input} placeholder="Tìm kiếm người dùng..." value={query} onChange={(event) => setQuery(event.target.value)} />
        <select className={styles.select} value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as typeof roleFilter)}>
          <option>Tất cả</option>
          <option>Học sinh</option>
          <option>Giáo viên</option>
          <option>Quản trị viên</option>
        </select>
        <select className={styles.select} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
          <option>Tất cả</option>
          <option>Hoạt động</option>
          <option>Bị khóa</option>
        </select>
        <button type="button" className={styles.secondaryTiny}>Áp dụng bộ lọc</button>
      </div>
      {actionMessage ? <p className={styles.metaNote}>{actionMessage}</p> : null}

      <article className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Danh sách người dùng</h2>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày đăng ký</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.email}</td>
                  <td><span className={item.role === 'Giáo viên' ? styles.badgeTeacher : item.role === 'Học sinh' ? styles.badgeStudent : styles.badgeAdmin}>{item.role}</span></td>
                  <td><span className={item.status === 'Hoạt động' ? styles.badgeActiveText : styles.badgeLockedText}>{item.status}</span></td>
                  <td>{item.joinedAt}</td>
                  <td>
                    <div className={styles.inlineActions}>
                      <button type="button" className={styles.iconButton} onClick={() => openConfirm('view', item)}>👁</button>
                      <button type="button" className={styles.iconButton} onClick={() => openConfirm('toggle-lock', item)}>{item.status === 'Hoạt động' ? '🔒' : '🔓'}</button>
                      <button type="button" className={styles.iconButton} onClick={() => openConfirm('message', item)}>✉</button>
                      <button type="button" className={styles.deleteButton} onClick={() => openConfirm('delete', item)}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filteredRows.length ? (
                <tr><td colSpan={6} className={styles.emptyCell}>Không có người dùng phù hợp.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </article>

      <div className={styles.paginationRow}>
        <span className={styles.metaNote}>Hiển thị 1-{filteredRows.length} trên {rows.length} người dùng</span>
        <div className={styles.inlineActions}>
          <button type="button" className={styles.pageButton}>Trước</button>
          <button type="button" className={styles.pageButton}>Sau</button>
        </div>
      </div>

      {pendingAction ? (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label="Xác nhận hành động">
          <div className={styles.modal}>
            <h3 className={styles.modalTitle}>{confirmTitle}</h3>
            <p className={styles.modalText}>{confirmDescription}</p>
            <div className={styles.modalActions}>
              <button type="button" className={styles.pageButton} onClick={closeConfirm}>Hủy</button>
              <button type="button" className={styles.secondaryTiny} onClick={confirmAction}>Xác nhận</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
