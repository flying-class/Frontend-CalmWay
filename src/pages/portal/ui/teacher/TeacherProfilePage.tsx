import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react'

import { getTeacherProfile, updateTeacherProfile, type TeacherProfileSnapshot } from '@features/teacher-portal'
import { useAuth } from '@features/auth'
import { Button } from '@shared/ui/Button'

import { EnterpriseImage } from './EnterpriseImage'
import styles from './TeacherPortal.module.css'
import { formatDateTime, getErrorMessage, isAbortError } from './utils'

export function TeacherProfilePage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [profile, setProfile] = useState<TeacherProfileSnapshot | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [bio, setBio] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [identityFile, setIdentityFile] = useState<File | null>(null)
  const [degreeFiles, setDegreeFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadProfile = useCallback(async () => {
    if (!accessToken) return

    setIsLoading(true)
    try {
      const payload = await getTeacherProfile(accessToken)
      setProfile(payload)
      setFullName(payload.profile.fullName ?? '')
      setPhone(payload.profile.phone ?? '')
      setBio(payload.profile.bio ?? '')
      setError(null)
    } catch (errorValue) {
      if (isAbortError(errorValue)) return
      setError(getErrorMessage(errorValue, 'Không thể tải hồ sơ giảng viên'))
    } finally {
      setIsLoading(false)
    }
  }, [accessToken])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    setAvatarFile(event.target.files?.[0] ?? null)
    event.target.value = ''
  }

  const handleIdentityChange = (event: ChangeEvent<HTMLInputElement>) => {
    setIdentityFile(event.target.files?.[0] ?? null)
    event.target.value = ''
  }

  const handleDegreesChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDegreeFiles(Array.from(event.target.files ?? []))
    event.target.value = ''
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!accessToken) return

    const isUploadingKyc = Boolean(identityFile || degreeFiles.length)
    if (isUploadingKyc && (!identityFile || degreeFiles.length === 0)) {
      setError('Khi cập nhật hồ sơ KYC, cần tải đủ CCCD/CMND và ít nhất 1 bằng cấp/chứng chỉ.')
      setSuccess(null)
      return
    }

    setIsSaving(true)
    try {
      await updateTeacherProfile(accessToken, {
        fullName,
        phone,
        bio,
        avatarFile,
        identityCardFile: identityFile,
        degreeFiles,
      })

      setAvatarFile(null)
      setIdentityFile(null)
      setDegreeFiles([])
      setSuccess('Đã cập nhật hồ sơ giảng viên.')
      setError(null)
      await loadProfile()
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể cập nhật hồ sơ giảng viên'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.pageTitle}>Hồ sơ giảng viên</h2>
          <p className={styles.pageNote}>Quản lý thông tin cá nhân và hồ sơ KYC một cách tách biệt.</p>
        </div>
        <Button variant="secondary" onClick={() => { void loadProfile() }} disabled={isLoading}>
          {isLoading ? 'Đang tải...' : 'Làm mới hồ sơ'}
        </Button>
      </div>

      {error ? <p className={styles.statusError}>{error}</p> : null}
      {success ? <p className={styles.statusSuccess}>{success}</p> : null}

      <div className={styles.grid2}>
        <article className={styles.card}>
          <h3 className={styles.cardTitle}>Trạng thái tài khoản</h3>
          <p className={styles.newsBody}><strong>Email:</strong> {profile?.email ?? '-'}</p>
          <p className={styles.newsBody}><strong>Vai trò:</strong> {profile?.role ?? '-'}</p>
          <p className={styles.newsBody}><strong>KYC:</strong> {profile?.kyc?.status ?? 'Chưa có'}</p>
          <p className={styles.newsBody}><strong>Cập nhật:</strong> {formatDateTime(profile?.updatedAt)}</p>
        </article>

        <article className={styles.card}>
          <h3 className={styles.cardTitle}>Ảnh đại diện hiện tại</h3>
          <EnterpriseImage
            src={profile?.profile.avatar}
            alt="Ảnh đại diện"
            fallbackText="Chưa có ảnh đại diện"
          />
        </article>
      </div>

      <form className={styles.formGrid} onSubmit={handleSubmit}>
        <label>
          Họ và tên
          <input className={styles.input} value={fullName} onChange={(event) => setFullName(event.target.value)} />
        </label>
        <label>
          Số điện thoại
          <input className={styles.input} value={phone} onChange={(event) => setPhone(event.target.value)} />
        </label>
        <label className={styles.fullWidth}>
          Tiểu sử
          <textarea className={styles.textarea} rows={4} value={bio} onChange={(event) => setBio(event.target.value)} />
        </label>
        <label>
          Ảnh đại diện mới
          <input type="file" accept="image/*" onChange={handleAvatarChange} />
        </label>
        <label>
          CCCD/CMND
          <input type="file" accept="image/*,.pdf" onChange={handleIdentityChange} />
        </label>
        <label>
          Bằng cấp/chứng chỉ
          <input type="file" multiple accept="image/*,.pdf" onChange={handleDegreesChange} />
        </label>
        <div className={styles.fullWidth}>
          <Button type="submit" disabled={isSaving}>{isSaving ? 'Đang lưu...' : 'Cập nhật hồ sơ'}</Button>
        </div>
      </form>
    </section>
  )
}
