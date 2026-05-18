import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'

import { Button } from '@shared/ui/Button'

import { EnterpriseImage } from './EnterpriseImage'
import styles from './TeacherPortal.module.css'

type GalleryItem = {
  id: string
  name: string
  url: string
  createdAt: string
}

export function TeacherMediaLibraryPage() {
  const [items, setItems] = useState<GalleryItem[]>([])
  const [selectedId, setSelectedId] = useState('')
  const itemsRef = useRef<GalleryItem[]>([])

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url))
    }
  }, [])

  const selectedImage = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  )

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return

    const newItems = files.map((file) => ({
      id: `img-${Date.now()}-${file.name}`,
      name: file.name,
      url: URL.createObjectURL(file),
      createdAt: new Date().toISOString(),
    }))

    setItems((prev) => [...newItems, ...prev])
    setSelectedId((current) => current || newItems[0]?.id || '')
    event.target.value = ''
  }

  const handleDelete = (id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) {
        URL.revokeObjectURL(target.url)
      }
      return prev.filter((item) => item.id !== id)
    })

    if (selectedId === id) {
      const fallback = items.find((item) => item.id !== id)
      setSelectedId(fallback?.id ?? '')
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.pageTitle}>Thư viện ảnh</h2>
          <p className={styles.pageNote}>Lưu ảnh tài nguyên giảng dạy, chọn nhanh để xem và quản lý.</p>
        </div>
        <div className={styles.inlineActions}>
          <label className={styles.uploadButton}>
            Tải ảnh lên
            <input className={styles.hiddenFileInput} type="file" accept="image/*" multiple onChange={handleUpload} />
          </label>
        </div>
      </div>

      <div className={styles.grid2}>
        <div className={styles.galleryGrid}>
          {items.length ? items.map((item) => (
            <article key={item.id} className={styles.card}>
              <EnterpriseImage src={item.url} alt={item.name} fallbackText="Ảnh không khả dụng" />
              <h3 className={styles.cardTitle}>{item.name}</h3>
              <div className={styles.inlineActions}>
                <Button variant="secondary" onClick={() => setSelectedId(item.id)}>Xem</Button>
                <Button variant="secondary" onClick={() => handleDelete(item.id)}>Xóa</Button>
              </div>
            </article>
          )) : (
            <article className={styles.card}>
              <p className={styles.emptyText}>Chưa có ảnh. Hãy chọn file để tải lên.</p>
            </article>
          )}
        </div>

        <article className={styles.listCard}>
          <h3 className={styles.cardTitle}>Ảnh đang chọn</h3>
          {selectedImage ? (
            <>
              <EnterpriseImage src={selectedImage.url} alt={selectedImage.name} fallbackText="Ảnh xem trước không khả dụng" />
              <p className={styles.newsBody}><strong>{selectedImage.name}</strong></p>
              <a href={selectedImage.url} target="_blank" rel="noreferrer">Mở ảnh ở tab mới</a>
            </>
          ) : (
            <p className={styles.emptyText}>Chọn ảnh để xem trước.</p>
          )}
        </article>
      </div>
    </section>
  )
}
