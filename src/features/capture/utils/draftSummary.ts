import { mergeTranscription } from '@/features/records'

import type { DraftSummary, LabelAnalysis } from '../types'

/** Analysis of a photo that was not analyzed (both readers off, or the analysis failed) */
export const unanalyzed = (width: number, height: number): LabelAnalysis => ({
  width,
  height,
  barcodes: [],
})

/** What the photos of a collection object add up to: its codes and its label text */
export function summarizeDraft(analyses: readonly LabelAnalysis[]): DraftSummary {
  const seen = new Set<string>()
  const codes = analyses
    .flatMap((a) => a.barcodes)
    .filter((c) => c.value && !seen.has(c.value) && seen.add(c.value))

  const read = analyses.filter((a) => a.text?.trim())
  let text = ''
  for (const a of read) {
    const t = a.text!.trim()
    if (!text.includes(t)) text = mergeTranscription(text, t)
  }
  if (!text) return { codes }

  return { codes, transcription: text }
}
