import { Search, UserRound, ChevronDown, CircleEllipsis, FileText, ShieldCheck, FileSearch, MessageSquareText } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'

import {
  reviewAdminCourse,
  type ReviewAdminCourseInput,
} from '@features/admin-portal'
import { useAuth } from '@features/auth'

import { isAbortError } from './admin/helpers'
import styles from './AdminDashboardPage.module.css'

type ModerationRow = {
  id: string
  userName: string
  contentType: 'Trò chuyện' | 'Bình luận'
  result: 'Bị gắn cờ' | 'An toàn'
  violation: string
  confidence: number
  time: string
}

const initialRows: ModerationRow[] = [
  { id: 'CNT-00123', userName: 'nguyen.an', contentType: 'Trò chuyện', result: 'Bị gắn cờ', violation: 'Ngôn ngữ thô tục', confidence: 92, time: '2023-10-26 14:30' },
  { id: 'CNT-00124', userName: 'trang.le', contentType: 'Bình luận', result: 'An toàn', violation: 'Không vi phạm', confidence: 10, time: '2023-10-26 14:28' },
  { id: 'CNT-00125', userName: 'khanh.do', contentType: 'Trò chuyện', result: 'Bị gắn cờ', violation: 'Bắt nạt', confidence: 88, time: '2023-10-26 14:25' },
  { id: 'CNT-00126', userName: 'hoa.pham', contentType: 'Bình luận', result: 'Bị gắn cờ', violation: 'Nội dung người lớn', confidence: 75, time: '2023-10-26 14:20' },
  { id: 'CNT-00127', userName: 'linh.vo', contentType: 'Trò chuyện', result: 'An toàn', violation: 'Không vi phạm', confidence: 5, time: '2023-10-26 14:15' },
  { id: 'CNT-00128', userName: 'huy.tran', contentType: 'Bình luận', result: 'Bị gắn cờ', violation: 'Phân biệt đối xử', confidence: 95, time: '2023-10-26 14:10' },
]

export function AdminCourseReviewPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [courseId, setCourseId] = useState('')
  const [status, setStatus] = useState<'APPROVED' | 'REJECTED'>('APPROVED')
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [searchId, setSearchId] = useState('')
  const [searchUser, setSearchUser] = useState('')
  const [typeFilter, setTypeFilter] = useState('Tất cả')
  const [resultFilter, setResultFilter] = useState('Tất cả')
  const [violationFilter, setViolationFilter] = useState('Tất cả')
  const [rows, setRows] = useState(initialRows)

  const filteredRows = useMemo(() => rows.filter((row) => {
    if (searchId.trim() && !row.id.toLowerCase().includes(searchId.trim().toLowerCase())) return false
    if (searchUser.trim() && !row.userName.toLowerCase().includes(searchUser.trim().toLowerCase())) return false
    if (typeFilter !== 'Tất cả' && row.contentType !== typeFilter) return false
    if (resultFilter !== 'Tất cả' && row.result !== resultFilter) return false
    if (violationFilter !== 'Tất cả' && row.violation !== violationFilter) return false
    return true
  }), [rows, searchId, searchUser, typeFilter, resultFilter, violationFilter])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!accessToken) return

    const trimmedCourseId = courseId.trim()
    if (!trimmedCourseId) {
      setErrorMessage('Vui lòng nhập ID khóa học.')
      return
    }

    const input: ReviewAdminCourseInput = status === 'APPROVED'
      ? { status: 'APPROVED' }
      : { status: 'REJECTED', reason: reason.trim() }

    if (input.status === 'REJECTED' && !input.reason) {
      setErrorMessage('Vui lòng nhập lý do từ chối khóa học.')
      return
    }

    setErrorMessage(null)
    setSuccessMessage(null)
    setIsSubmitting(true)

    try {
      const payload = await reviewAdminCourse(accessToken, trimmedCourseId, input)
      const message =
        typeof payload === 'object' && payload !== null && 'message' in payload && typeof payload.message === 'string'
          ? payload.message
          : 'Đã cập nhật trạng thái khóa học.'
      setSuccessMessage(message)

      const now = new Date()
      const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      setRows((prev) => [{
        id: trimmedCourseId.toUpperCase(),
        userName: 'admin.review',
        contentType: 'Bình luận',
        result: input.status === 'APPROVED' ? 'An toàn' : 'Bị gắn cờ',
        violation: input.status === 'APPROVED' ? 'Không vi phạm' : (input.reason ?? 'Cần xem lại'),
        confidence: input.status === 'APPROVED' ? 15 : 90,
        time: stamp,
      }, ...prev])

      setCourseId('')
      setReason('')
      setStatus('APPROVED')
    } catch (error) {
      if (isAbortError(error)) return
      setErrorMessage('Không thể duyệt khóa học.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className={styles.sectionCard}>
      <div className={styles.filterPanelDark}>
        <label className={styles.fieldIconDark}>
          <Search size={15} />
          <input className={styles.inputDark} placeholder="Tìm kiếm theo ID Nội dung" value={searchId} onChange={(event) => setSearchId(event.target.value)} />
        </label>

        <label className={styles.fieldIconDark}>
          <UserRound size={15} />
          <input className={styles.inputDark} placeholder="Tìm kiếm theo Người dùng" value={searchUser} onChange={(event) => setSearchUser(event.target.value)} />
        </label>

        <label className={styles.selectDarkWrap}>
          <FileText size={15} />
          <select className={styles.selectDark} value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option>Tất cả</option>
            <option>Trò chuyện</option>
            <option>Bình luận</option>
          </select>
          <ChevronDown size={15} />
        </label>

        <label className={styles.selectDarkWrap}>
          <ShieldCheck size={15} />
          <select className={styles.selectDark} value={resultFilter} onChange={(event) => setResultFilter(event.target.value)}>
            <option>Tất cả</option>
            <option>An toàn</option>
            <option>Bị gắn cờ</option>
          </select>
          <ChevronDown size={15} />
        </label>

        <label className={styles.selectDarkWrap}>
          <FileSearch size={15} />
          <select className={styles.selectDark} value={violationFilter} onChange={(event) => setViolationFilter(event.target.value)}>
            <option>Tất cả</option>
            <option>Không vi phạm</option>
            <option>Ngôn ngữ thô tục</option>
            <option>Bắt nạt</option>
            <option>Nội dung người lớn</option>
            <option>Phân biệt đối xử</option>
          </select>
          <ChevronDown size={15} />
        </label>
      </div>

      <div className={styles.tableWrapDark}>
        <h2 className={styles.sectionTitle}>Bản ghi kiểm duyệt</h2>
        <table className={styles.tableDark}>
          <thead>
            <tr>
              <th>ID Nội dung</th>
              <th>Loại Nội dung</th>
              <th>Kết quả quét</th>
              <th>Loại vi phạm</th>
              <th>Điểm Độ tin cậy</th>
              <th>Thời gian</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row) => (
              <tr key={`${row.id}-${row.time}`}>
                <td>{row.id.slice(0, 8)}<br />{row.id.slice(8)}</td>
                <td><span className={styles.typeBadgeDark}><MessageSquareText size={12} />{row.contentType}</span></td>
                <td>
                  <span className={row.result === 'Bị gắn cờ' ? styles.riskBadgeDark : styles.safeBadgeDark}>
                    {row.result}
                  </span>
                </td>
                <td>{row.violation}</td>
                <td>{row.confidence}%</td>
                <td>{row.time.split(' ')[0]}<br />{row.time.split(' ')[1]}</td>
                <td className={styles.actionCellDark}>
                  <a href="#context">Xem ngữ cảnh</a>
                  <button type="button" className={styles.iconGhostBtn} aria-label="Xem thêm">
                    <CircleEllipsis size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className={styles.lookupFormDark} onSubmit={handleSubmit}>
        <p className={styles.sectionNote}>API Doc: <code>PATCH /admin/courses/:id/review</code></p>
        <div className={styles.inlineInputsDark}>
          <input
            className={styles.inputDark}
            value={courseId}
            onChange={(event) => setCourseId(event.target.value)}
            placeholder="ID khóa học cần duyệt"
          />
          <select className={styles.selectDarkPlain} value={status} onChange={(event) => setStatus(event.target.value as 'APPROVED' | 'REJECTED')}>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
          {status === 'REJECTED' ? (
            <input
              className={styles.inputDark}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Lý do từ chối"
            />
          ) : null}
          <button type="submit" className={styles.primaryDarkBtn} disabled={isSubmitting}>
            {isSubmitting ? 'Đang cập nhật...' : 'Cập nhật kiểm duyệt'}
          </button>
        </div>
        {errorMessage && <p className={styles.errorText}>{errorMessage}</p>}
        {successMessage && <p className={styles.metaNote}>{successMessage}</p>}
      </form>
    </section>
  )
}
