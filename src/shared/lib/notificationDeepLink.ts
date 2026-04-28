import type { NotificationEntity } from '@entities/notification'

import { pickFirstNumber, pickFirstString } from './pick'

const PENDING_DEEPLINK_STORAGE_KEY = 'notification:pending-deeplink'
const HIGHLIGHT_CLASS = 'notification-target-highlight'
const HIGHLIGHT_STYLE_ID = 'notification-target-highlight-style'

type UnknownRecord = Record<string, unknown>

export type NotificationDeepLinkPayload = {
  anchorId?: string
  tabId?: string
  accordionId?: string
  offset: number
  highlightMs: number
}

export type NotificationDeepLinkNavigation = {
  to: string
  payload: NotificationDeepLinkPayload
}

function toRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' ? (value as UnknownRecord) : {}
}

function normalizeAnchorId(value?: string): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  return trimmed.startsWith('#') ? trimmed.slice(1) : trimmed
}

function readNotificationLink(item: NotificationEntity): string | undefined {
  const metadata = toRecord(item.metadata)
  return (
    pickFirstString(item, ['deepLink', 'url', 'link', 'path', 'route', 'targetUrl']) ??
    pickFirstString(metadata, ['deepLink', 'url', 'link', 'path', 'route', 'targetUrl'])
  )
}

function readPayload(item: NotificationEntity): NotificationDeepLinkPayload {
  const metadata = toRecord(item.metadata)
  const anchorId =
    normalizeAnchorId(pickFirstString(metadata, ['anchorId', 'anchor', 'targetId']))
  const tabId = pickFirstString(metadata, ['tabId', 'tab', 'tabKey'])
  const accordionId = pickFirstString(metadata, ['accordionId', 'accordion', 'sectionId'])
  const offset = pickFirstNumber(metadata, ['scrollOffset', 'offset', 'anchorOffset']) ?? 88
  const highlightMs = pickFirstNumber(metadata, ['highlightMs', 'highlightDuration']) ?? 2500

  return {
    anchorId,
    tabId,
    accordionId,
    offset,
    highlightMs,
  }
}

function isExternalUrl(rawLink: string): boolean {
  if (!/^https?:\/\//i.test(rawLink)) return false

  try {
    const url = new URL(rawLink)
    return url.origin !== window.location.origin
  } catch {
    return true
  }
}

function buildTargetPath(rawLink: string): string | null {
  const trimmed = rawLink.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('#')) {
    return `${window.location.pathname}${window.location.search}${trimmed}`
  }

  if (isExternalUrl(trimmed)) return null

  try {
    const url = new URL(trimmed, window.location.origin)
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    if (trimmed.startsWith('/')) return trimmed
    return `/${trimmed}`
  }
}

export function buildNotificationDeepLinkNavigation(item: NotificationEntity): NotificationDeepLinkNavigation | null {
  const payload = readPayload(item)
  const rawLink = readNotificationLink(item)

  if (!rawLink && !payload.anchorId && !payload.tabId && !payload.accordionId) {
    return null
  }

  const basePath = rawLink ? buildTargetPath(rawLink) : `${window.location.pathname}${window.location.search}`
  if (!basePath) return null

  if (payload.anchorId && !basePath.includes('#')) {
    return {
      to: `${basePath}#${encodeURIComponent(payload.anchorId)}`,
      payload,
    }
  }

  const hashIndex = basePath.indexOf('#')
  const hash = hashIndex >= 0 ? basePath.slice(hashIndex + 1) : ''
  const anchorFromHash = normalizeAnchorId(decodeURIComponent(hash))

  return {
    to: basePath,
    payload: {
      ...payload,
      anchorId: payload.anchorId ?? anchorFromHash,
    },
  }
}

export function persistPendingNotificationDeepLink(payload: NotificationDeepLinkPayload) {
  try {
    window.sessionStorage.setItem(PENDING_DEEPLINK_STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage errors and continue with navigation state only.
  }
}

export function consumePendingNotificationDeepLink(): NotificationDeepLinkPayload | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_DEEPLINK_STORAGE_KEY)
    if (!raw) return null
    window.sessionStorage.removeItem(PENDING_DEEPLINK_STORAGE_KEY)
    const parsed = JSON.parse(raw) as NotificationDeepLinkPayload
    return parsed
  } catch {
    return null
  }
}

function ensureHighlightStyle() {
  if (document.getElementById(HIGHLIGHT_STYLE_ID)) return

  const style = document.createElement('style')
  style.id = HIGHLIGHT_STYLE_ID
  style.textContent = `
    .${HIGHLIGHT_CLASS} {
      animation: notification-target-pulse 2.5s ease;
      outline: 2px solid #3d7af5;
      outline-offset: 4px;
      border-radius: 8px;
    }

    @keyframes notification-target-pulse {
      0% { box-shadow: 0 0 0 0 rgba(61, 122, 245, 0.55); }
      70% { box-shadow: 0 0 0 14px rgba(61, 122, 245, 0); }
      100% { box-shadow: 0 0 0 0 rgba(61, 122, 245, 0); }
    }
  `

  document.head.appendChild(style)
}

function findScrollableParent(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement

  while (parent) {
    const style = window.getComputedStyle(parent)
    const canScroll = /(auto|scroll)/.test(style.overflowY)
    if (canScroll && parent.scrollHeight > parent.clientHeight) return parent
    parent = parent.parentElement
  }

  return null
}

function scrollIntoViewWithOffset(element: HTMLElement, offset: number) {
  const scrollParent = findScrollableParent(element)

  if (!scrollParent) {
    const top = window.scrollY + element.getBoundingClientRect().top - offset
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    return
  }

  const containerRect = scrollParent.getBoundingClientRect()
  const elementRect = element.getBoundingClientRect()
  const top = scrollParent.scrollTop + (elementRect.top - containerRect.top) - offset

  scrollParent.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
}

function openAncestorDetails(element: HTMLElement) {
  let current: HTMLElement | null = element

  while (current) {
    if (current instanceof HTMLDetailsElement) {
      current.open = true
    }
    current = current.parentElement
  }
}

function openTab(tabId: string) {
  const selectors = [
    `[data-tab-id="${tabId}"]`,
    `[data-tab-key="${tabId}"]`,
    `#tab-${tabId}`,
    `[aria-controls="tab-panel-${tabId}"]`,
  ]

  for (const selector of selectors) {
    const target = document.querySelector<HTMLElement>(selector)
    if (!target) continue
    target.click()
    return
  }
}

function openAccordion(accordionId: string) {
  const selectors = [
    `[data-accordion-id="${accordionId}"]`,
    `#accordion-${accordionId}`,
    `details#${accordionId}`,
    `[aria-controls="${accordionId}"]`,
  ]

  for (const selector of selectors) {
    const target = document.querySelector<HTMLElement>(selector)
    if (!target) continue

    if (target instanceof HTMLDetailsElement) {
      target.open = true
      return
    }

    target.click()
    return
  }
}

function highlightTarget(element: HTMLElement, highlightMs: number) {
  ensureHighlightStyle()
  element.classList.add(HIGHLIGHT_CLASS)

  window.setTimeout(() => {
    element.classList.remove(HIGHLIGHT_CLASS)
  }, Math.max(500, highlightMs))
}

export function applyNotificationDeepLinkEffects(payload: NotificationDeepLinkPayload): boolean {
  if (payload.tabId) openTab(payload.tabId)
  if (payload.accordionId) openAccordion(payload.accordionId)

  if (!payload.anchorId) return true

  const target =
    document.getElementById(payload.anchorId) ??
    document.querySelector<HTMLElement>(`[data-anchor-id="${payload.anchorId}"]`)

  if (!target) return false

  openAncestorDetails(target)
  scrollIntoViewWithOffset(target, payload.offset)
  highlightTarget(target, payload.highlightMs)

  return true
}
