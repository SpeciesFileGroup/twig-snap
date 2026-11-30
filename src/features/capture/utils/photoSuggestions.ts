import type { CaptureRecord, PhotoFindings } from '@/features/records'

import type { LabelAnalysis } from '../types'

export type PhotoSuggestions = {
  /** What can be applied to the record (offered to the user, never applied silently) */
  findings: PhotoFindings
  /** Codes found that differ from the record's identifier; reported but never applied */
  otherCodes: string[]
}

/**
 * What photos added to an existing record can contribute. Typical case: the first photo shows the
 * specimen (no code, no text) and the next ones show its labels.
 */
export function suggestFromPhotos(
  record: Pick<CaptureRecord, 'identifier' | 'transcription'>,
  analyses: readonly LabelAnalysis[],
): PhotoSuggestions {
  const seen = new Set<string>()
  const codes = analyses
    .flatMap((a) => a.barcodes)
    .filter((c) => c.value && !seen.has(c.value) && seen.add(c.value))

  const code = record.identifier ? undefined : codes[0]
  const otherCodes = codes.filter((c) => c !== code && c.value !== record.identifier).map((c) => c.value)

  const current = record.transcription
  const text = analyses
    .map((a) => a.text?.trim() ?? '')
    .filter((t) => t && !current.includes(t))
    .join('\n\n')

  return {
    findings: {
      ...(code && { code: { value: code.value, format: code.format } }),
      ...(text && { text }),
    },
    otherCodes,
  }
}

/** One-line summary of what photos added to a record changed, for a toast */
export function describeFindings({ code, text }: PhotoFindings, otherCodes: readonly string[]): string {
  const different = otherCodes.length ? ` · Different code found: ${otherCodes.join(', ')}` : ''
  if (code && text) return `Identifier set to ${code.value}, label text added${different}`
  if (code) return `Identifier set to ${code.value}${different}`
  if (text) return `Label text added${different}`
  return otherCodes.length ? `Different code found: ${otherCodes.join(', ')} (not applied)` : 'Photo added'
}
