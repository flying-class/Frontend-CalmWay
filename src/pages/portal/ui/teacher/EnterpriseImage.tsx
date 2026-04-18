import { useMemo, useState } from 'react'

import styles from './TeacherPortal.module.css'

type EnterpriseImageProps = {
  src?: string
  alt: string
  className?: string
  fallbackText?: string
}

export function EnterpriseImage({
  src,
  alt,
  className,
  fallbackText = 'Không thể hiển thị ảnh',
}: EnterpriseImageProps) {
  const [isError, setIsError] = useState(false)
  const normalizedSrc = useMemo(() => src?.trim() ?? '', [src])

  if (!normalizedSrc || isError) {
    return <div className={styles.imagePlaceholder}>{fallbackText}</div>
  }

  return (
    <img
      src={normalizedSrc}
      alt={alt}
      className={`${styles.thumbnail} ${className ?? ''}`.trim()}
      loading="lazy"
      onError={() => setIsError(true)}
      referrerPolicy="no-referrer"
    />
  )
}
