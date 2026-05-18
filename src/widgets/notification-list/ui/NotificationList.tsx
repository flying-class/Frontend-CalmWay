import styles from './NotificationList.module.css'

import { useEffect, useState } from 'react'
import { Award } from 'lucide-react'

import {
  listNotifications,
  listUserNotifications,
  markNotificationRead,
  type NotificationEntity,
} from '@entities/notification'
import { getAuthUserId } from '@shared/lib/authSession'
import { pickFirstString } from '@shared/lib/pick'

function readNotificationId(item: NotificationEntity, index: number): string {
  return pickFirstString(item, ['id', '_id']) ?? `notification-${index}`
}

function readNotificationMessage(item: NotificationEntity): string {
  return (
    pickFirstString(item, ['message', 'content', 'body']) ??
    pickFirstString(item, ['title']) ??
    'Không có nội dung thông báo.'
  )
}

export function NotificationList() {
  const [notifications, setNotifications] = useState<NotificationEntity[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const currentUserId = getAuthUserId()

    const fetchNotifications = async () => {
      try {
        const data = currentUserId
          ? await listUserNotifications(currentUserId, controller.signal)
          : await listNotifications(controller.signal)

        setNotifications(data)
      } catch (error) {
        const errorName = (error as { name?: unknown } | null)?.name
        if (errorName === 'AbortError') return
        console.error('Fetch notifications failed:', error)
        setNotifications([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchNotifications()
    return () => controller.abort()
  }, [])

  const handleRead = async (item: NotificationEntity) => {
    const id = pickFirstString(item, ['id', '_id'])
    if (!id) return

    try {
      await markNotificationRead(id)
      setNotifications((prev) =>
        prev.map((entry) => {
          const entryId = pickFirstString(entry, ['id', '_id'])
          if (entryId !== id) return entry
          return { ...entry, isRead: true }
        }),
      )
    } catch (error) {
      console.error('Mark notification as read failed:', error)
    }
  }

  return (
    <aside className={styles.container}>
      <div className={styles.headerContainer}>
        <div className={styles.headerText}>Thông báo</div>
        <div className={styles.line} />
      </div>

      <div className={styles.itemsWrapper}>
        {isLoading && <div className={styles.emptyText}>Đang tải thông báo...</div>}

        {!isLoading && notifications.length === 0 && (
          <div className={styles.emptyText}>Chưa có thông báo mới.</div>
        )}

        {!isLoading && notifications.map((item, index) => {
          const id = readNotificationId(item, index)
          const message = readNotificationMessage(item)
          const isRead = Boolean(item.isRead)

          return (
            <button
              key={id}
              type="button"
              className={`${styles.item} ${isRead ? styles.itemRead : ''}`}
              onClick={() => handleRead(item)}
            >
              <Award className={styles.icon} />
              <div className={styles.itemText}>{message}</div>
              {index < notifications.length - 1 && <div className={styles.itemLine} />}
            </button>
          )
        })}
      </div>
    </aside>
  )
}
