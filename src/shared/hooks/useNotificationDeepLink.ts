import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import {
  applyNotificationDeepLinkEffects,
  consumePendingNotificationDeepLink,
  type NotificationDeepLinkPayload,
} from '@shared/lib/notificationDeepLink'

type LocationState = {
  notificationOpen?: NotificationDeepLinkPayload
}

function readAnchorFromHash(hash: string): string | undefined {
  if (!hash) return undefined
  const value = hash.startsWith('#') ? hash.slice(1) : hash
  if (!value) return undefined

  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function useNotificationDeepLink() {
  const location = useLocation()

  useEffect(() => {
    const state = (location.state as LocationState | null)?.notificationOpen
    const pending = consumePendingNotificationDeepLink()

    const payload: NotificationDeepLinkPayload | null = state || pending
      ? {
          offset: state?.offset ?? pending?.offset ?? 88,
          highlightMs: state?.highlightMs ?? pending?.highlightMs ?? 2500,
          tabId: state?.tabId ?? pending?.tabId,
          accordionId: state?.accordionId ?? pending?.accordionId,
          anchorId:
            state?.anchorId ??
            pending?.anchorId ??
            readAnchorFromHash(location.hash),
        }
      : null

    if (!payload) return

    let attempts = 0
    const maxAttempts = 20

    const interval = window.setInterval(() => {
      attempts += 1
      const done = applyNotificationDeepLinkEffects(payload)
      if (done || attempts >= maxAttempts) {
        window.clearInterval(interval)
      }
    }, 120)

    return () => window.clearInterval(interval)
  }, [location.key, location.hash, location.state])
}
