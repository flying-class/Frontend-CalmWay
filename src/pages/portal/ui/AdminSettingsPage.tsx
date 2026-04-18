import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  listAdminSettings,
  updateAdminSetting,
  type AdminSystemSetting,
} from '@features/admin-portal'
import { useAuth } from '@features/auth'
import { Button } from '@shared/ui/Button'

import { formatDateTime, isAbortError } from './admin/helpers'
import styles from './AdminDashboardPage.module.css'

export function AdminSettingsPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [settings, setSettings] = useState<AdminSystemSetting[]>([])
  const [draftValues, setDraftValues] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [updatingKey, setUpdatingKey] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const fetchSettings = useCallback(async (signal?: AbortSignal) => {
    if (!accessToken) return
    setIsLoading(true)

    try {
      const result = await listAdminSettings(accessToken, signal)
      setSettings(result.items)
      setDraftValues(
        Object.fromEntries(
          result.items.map((setting) => [setting.key, setting.value]),
        ),
      )
      setErrorMessage(null)
    } catch (error) {
      if (isAbortError(error)) return
      setSettings([])
      setErrorMessage('Không thể tải cấu hình hệ thống.')
    } finally {
      setIsLoading(false)
    }
  }, [accessToken])

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    void fetchSettings(controller.signal)
    return () => controller.abort()
  }, [accessToken, fetchSettings])

  const onUpdateSetting = async (setting: AdminSystemSetting) => {
    if (!accessToken) return

    const value = draftValues[setting.key] ?? ''
    if (value === setting.value) return

    setUpdatingKey(setting.key)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      const response = await updateAdminSetting(
        accessToken,
        setting.key,
        {
          value,
        },
      )

      const message =
        typeof response === 'object' && response !== null && 'message' in response && typeof response.message === 'string'
          ? response.message
          : `Đã cập nhật ${setting.key}`

      setSuccessMessage(message)
      await fetchSettings()
    } catch (error) {
      if (isAbortError(error)) return
      setErrorMessage(`Không thể cập nhật cấu hình ${setting.key}.`)
    } finally {
      setUpdatingKey(null)
    }
  }

  const tableRows = useMemo(() => settings, [settings])

  return (
    <section className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Cấu hình hệ thống</h2>
          <p className={styles.sectionNote}>
            Nguồn: <code>GET /admin/settings</code>, <code>PATCH /admin/settings/:key</code>
          </p>
        </div>

        <Button variant="secondary" onClick={() => { void fetchSettings() }} disabled={isLoading}>
          {isLoading ? 'Đang tải...' : 'Làm Mới'}
        </Button>
      </div>

      {errorMessage && <p className={styles.errorText}>{errorMessage}</p>}
      {successMessage && <p className={styles.metaNote}>{successMessage}</p>}

      {isLoading ? (
        <p className={styles.emptyText}>Đang tải cấu hình hệ thống...</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Khóa</th>
                <th>Tên</th>
                <th>Kiểu dữ liệu</th>
                <th>Giá trị</th>
                <th>Cập nhật lúc</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.length ? (
                tableRows.map((setting) => (
                  <tr key={setting.key}>
                    <td><code>{setting.key}</code></td>
                    <td>{setting.name ?? 'Không có'}</td>
                    <td>{setting.dataType ?? 'Không có'}</td>
                    <td>
                      <input
                        className={styles.input}
                        value={draftValues[setting.key] ?? ''}
                        onChange={(event) => {
                          const nextValue = event.target.value
                          setDraftValues((prev) => ({
                            ...prev,
                            [setting.key]: nextValue,
                          }))
                        }}
                      />
                    </td>
                    <td>{formatDateTime(setting.updatedAt)}</td>
                    <td>
                      <Button
                        variant="secondary"
                        onClick={() => { void onUpdateSetting(setting) }}
                        disabled={updatingKey === setting.key || draftValues[setting.key] === setting.value}
                      >
                        {updatingKey === setting.key ? 'Đang lưu...' : 'Lưu'}
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className={styles.emptyCell}>Không có cấu hình nào.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
