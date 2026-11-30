import type { CaptureRecord } from '../types'

export function orphanedPhotoUris(removed: readonly string[], remaining: readonly CaptureRecord[]) {
  const inUse = new Set(remaining.flatMap((r) => r.photos))
  return [...new Set(removed)].filter((uri) => !inUse.has(uri))
}

export function mergeTranscription(current: string, addition: string): string {
  const base = current.trim()
  const extra = addition.trim()
  if (!extra) return base
  return base ? `${base}\n\n${extra}` : extra
}

export function extensionOf(uri: string): string {
  const match = /\.([a-z0-9]{2,5})(?:[?#].*)?$/i.exec(uri.split('/').pop() ?? '')
  return match ? match[1]!.toLowerCase() : 'jpg'
}
