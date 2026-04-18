import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react'

import { chatWithAiAssistant, getAiAssistantModels } from '@features/teacher-portal'
import { useAuth } from '@features/auth'
import { Button } from '@shared/ui/Button'

import styles from './TeacherPortal.module.css'
import { getErrorMessage, isAbortError } from './utils'

export function TeacherAiAssistantPage() {
  const { session } = useAuth()
  const accessToken = session?.accessToken

  const [isLoadingModels, setIsLoadingModels] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [models, setModels] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [reply, setReply] = useState('')
  const [error, setError] = useState<string | null>(null)

  const loadModels = useCallback(async () => {
    if (!accessToken) return

    setIsLoadingModels(true)
    try {
      const payload = await getAiAssistantModels(accessToken)
      setModels(payload.models)
      setError(null)
    } catch (errorValue) {
      if (isAbortError(errorValue)) return
      setError(getErrorMessage(errorValue, 'Không thể tải danh sách model AI'))
    } finally {
      setIsLoadingModels(false)
    }
  }, [accessToken])

  useEffect(() => {
    void loadModels()
  }, [loadModels])

  const handleAttachment = (event: ChangeEvent<HTMLInputElement>) => {
    setAttachment(event.target.files?.[0] ?? null)
    event.target.value = ''
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!accessToken) return

    const trimmedMessage = message.trim()
    if (!trimmedMessage) {
      setError('Vui lòng nhập câu hỏi cho AI trợ giảng.')
      return
    }

    setIsSending(true)
    try {
      const payload = await chatWithAiAssistant(accessToken, {
        message: trimmedMessage,
        file: attachment,
      })

      setReply(payload.reply || '(AI không trả nội dung)')
      setMessage('')
      setAttachment(null)
      setError(null)
    } catch (errorValue) {
      setError(getErrorMessage(errorValue, 'Không thể gửi yêu cầu tới AI'))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.pageTitle}>AI trợ giảng</h2>
          <p className={styles.pageNote}>Đặt câu hỏi nghiệp vụ lớp học và nhận phản hồi trực tiếp từ AI assistant.</p>
        </div>
        <Button variant="secondary" onClick={() => { void loadModels() }} disabled={isLoadingModels}>
          {isLoadingModels ? 'Đang tải...' : 'Làm mới model'}
        </Button>
      </div>

      <p className={styles.pageNote}>Model khả dụng: {models.length ? models.join(', ') : 'Chưa có dữ liệu'}</p>
      {error ? <p className={styles.statusError}>{error}</p> : null}

      <form className={styles.formGrid} onSubmit={handleSubmit}>
        <label className={styles.fullWidth}>
          Nội dung câu hỏi
          <textarea
            className={styles.textarea}
            rows={4}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Ví dụ: Gợi ý kế hoạch 4 tuần cho lớp nhập môn..."
          />
        </label>
        <label>
          Đính kèm file
          <input type="file" accept="image/*,.pdf,.doc,.docx" onChange={handleAttachment} />
        </label>
        <div className={styles.fullWidth}>
          <Button type="submit" disabled={isSending}>{isSending ? 'Đang gửi...' : 'Gửi yêu cầu AI'}</Button>
        </div>
      </form>

      <div className={styles.responseBox}>{reply || 'Chưa có phản hồi AI.'}</div>
    </section>
  )
}
