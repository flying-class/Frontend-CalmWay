import { useMemo, useState, type FormEvent } from 'react'

import { Button } from '@shared/ui/Button'

import { EnterpriseImage } from './EnterpriseImage'
import styles from './TeacherPortal.module.css'
import { formatDateTime } from './utils'

type TeacherNewsItem = {
  id: string
  title: string
  summary: string
  content: string
  imageUrl?: string
  createdAt: string
}

const DEFAULT_NEWS: TeacherNewsItem[] = [
  {
    id: 'news-1',
    title: 'Thông báo lịch bảo trì lớp học trực tuyến',
    summary: 'Hệ thống lớp học sẽ bảo trì ngắn vào cuối tuần này.',
    content: 'Khung giờ bảo trì dự kiến từ 23:00 đến 23:45 Chủ nhật. Vui lòng chủ động lịch dạy và thông báo cho học viên.',
    createdAt: new Date().toISOString(),
    imageUrl: '',
  },
]

export function TeacherNewsPage() {
  const [news, setNews] = useState<TeacherNewsItem[]>(DEFAULT_NEWS)
  const [selectedId, setSelectedId] = useState(DEFAULT_NEWS[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')

  const selectedNews = useMemo(
    () => news.find((item) => item.id === selectedId) ?? null,
    [news, selectedId],
  )

  const handleSubmitNews = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedTitle = title.trim()
    const trimmedSummary = summary.trim()
    const trimmedContent = content.trim()

    if (!trimmedTitle || !trimmedSummary || !trimmedContent) {
      return
    }

    const item: TeacherNewsItem = {
      id: `news-${Date.now()}`,
      title: trimmedTitle,
      summary: trimmedSummary,
      content: trimmedContent,
      imageUrl: imageUrl.trim() || undefined,
      createdAt: new Date().toISOString(),
    }

    setNews((prev) => [item, ...prev])
    setSelectedId(item.id)
    setTitle('')
    setSummary('')
    setContent('')
    setImageUrl('')
  }

  const handleDeleteNews = (id: string) => {
    setNews((prev) => prev.filter((item) => item.id !== id))
    if (selectedId === id) {
      const fallback = news.find((item) => item.id !== id)
      setSelectedId(fallback?.id ?? '')
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.pageTitle}>Bản tin giảng viên</h2>
          <p className={styles.pageNote}>Đăng thông báo, nội dung tin tức và hình minh họa theo từng bản tin.</p>
        </div>
      </div>

      <form className={styles.formGrid} onSubmit={handleSubmitNews}>
        <label>
          Tiêu đề
          <input className={styles.input} value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          Tóm tắt
          <input className={styles.input} value={summary} onChange={(event) => setSummary(event.target.value)} />
        </label>
        <label className={styles.fullWidth}>
          Ảnh minh họa (URL)
          <input className={styles.input} value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://..." />
        </label>
        <label className={styles.fullWidth}>
          Nội dung chi tiết
          <textarea className={styles.textarea} rows={4} value={content} onChange={(event) => setContent(event.target.value)} />
        </label>
        <div className={styles.fullWidth}>
          <Button type="submit">Đăng bản tin</Button>
        </div>
      </form>

      <div className={styles.grid2}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tiêu đề</th>
                <th>Tóm tắt</th>
                <th>Thời gian</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {news.length ? news.map((item) => (
                <tr key={item.id} className={selectedId === item.id ? styles.tableActiveRow : ''}>
                  <td>{item.title}</td>
                  <td>{item.summary}</td>
                  <td>{formatDateTime(item.createdAt)}</td>
                  <td>
                    <div className={styles.inlineActions}>
                      <Button variant="secondary" onClick={() => setSelectedId(item.id)}>Xem</Button>
                      <Button variant="secondary" onClick={() => handleDeleteNews(item.id)}>Xóa</Button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className={styles.emptyCell}>Chưa có bản tin nào.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <article className={styles.listCard}>
          <h3 className={styles.cardTitle}>Chi tiết bản tin</h3>
          {selectedNews ? (
            <>
              <EnterpriseImage
                src={selectedNews.imageUrl}
                alt={selectedNews.title}
                fallbackText="Bản tin chưa có ảnh minh họa"
              />
              <p className={styles.newsMeta}>{formatDateTime(selectedNews.createdAt)}</p>
              <p className={styles.newsBody}><strong>{selectedNews.title}</strong></p>
              <p className={styles.newsBody}>{selectedNews.content}</p>
            </>
          ) : (
            <p className={styles.emptyText}>Chọn một bản tin để xem chi tiết.</p>
          )}
        </article>
      </div>
    </section>
  )
}
