export type ServerUrlResult = { url: string } | { error: 'invalid' | 'http-off' }

/**
 * Turns the home server address into the instance root that the API clients build their paths on:
 * adds https:// when there is no scheme and drops trailing slashes.
 * http:// is only accepted with `allowHttp` (Settings → Home server).
 */
export function parseServerUrl(input: string, { allowHttp = false } = {}): ServerUrlResult {
  const url = normalizeServerUrl(input)
  if (!url) return { error: 'invalid' }
  if (!allowHttp && url.startsWith('http:')) return { error: 'http-off' }
  return { url }
}

/** Normalized http(s) URL, or null when it is not a usable one (http is allowed here) */
export function normalizeServerUrl(input: string): string | null {
  let value = input.trim()
  if (!value) return null
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `https://${value}`

  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (!url.hostname || /\s/.test(url.hostname)) return null

  const path = url.pathname.replace(/\/+$/, '')
  return `${url.protocol}//${url.host}${path}`
}
