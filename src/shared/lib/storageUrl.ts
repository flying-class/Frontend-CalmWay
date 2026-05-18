const INTERNAL_STORAGE_HOSTS = new Set(['minio'])

function resolveBrowserHostname(): string | undefined {
  if (typeof window === 'undefined') return undefined

  const hostname = window.location.hostname.trim()
  if (!hostname) return undefined

  // `0.0.0.0` is not routable from browser location bar in common local setups.
  if (hostname === '0.0.0.0') return 'localhost'

  return hostname
}

export function normalizeStorageUrlForBrowser(url: string | undefined): string | undefined {
  if (!url) return undefined

  const trimmed = url.trim()
  if (!trimmed) return undefined

  if (!/^https?:\/\//i.test(trimmed)) return trimmed

  try {
    const parsed = new URL(trimmed)
    const sourceHostname = parsed.hostname.toLowerCase()

    if (!INTERNAL_STORAGE_HOSTS.has(sourceHostname)) return parsed.toString()

    const browserHostname = resolveBrowserHostname()
    if (!browserHostname) return parsed.toString()

    parsed.hostname = browserHostname
    return parsed.toString()
  } catch {
    return trimmed
  }
}

export function normalizeStorageUrlsForBrowser(urls: string[]): string[] {
  const normalized = urls
    .map((url) => normalizeStorageUrlForBrowser(url))
    .filter((value): value is string => typeof value === 'string' && !!value.trim())

  return Array.from(new Set(normalized))
}
