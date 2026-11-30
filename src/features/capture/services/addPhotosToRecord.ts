import {
  addPhotos,
  applyPhotoFindings,
  getRecord,
  type PhotoFindings,
  type RecordFields,
} from '@/features/records'

import type { DetectedBarcode, DraftPhotoInput } from '../types'
import { storeAnalyzedPhoto } from './storePhoto'
import { summarizeDraft } from '../utils/draftSummary'
import { suggestFromPhotos } from '../utils/photoSuggestions'

export type AddPhotosResult = {
  /** Stored copies added to the record, to undo */
  photoUris: string[]
  /** What was applied to the record automatically (code when it had none, new label text) */
  applied: PhotoFindings
  /** Codes that differ from the record's identifier: reported, never applied */
  otherCodes: string[]
  /** The record's fields before applying, to undo */
  previous: RecordFields
}

/**
 * Adds photos already analyzed in the camera screen to an existing record, and applies what they
 * contribute: the identifier if the record had none (`code`, chosen by the user when the photos show
 * several; the first one found otherwise) and label text not yet transcribed.
 * Callers offer an undo with `restoreRecordFields(recordId, result.previous)`.
 */
export async function addPhotosToRecord(
  recordId: string,
  photos: readonly DraftPhotoInput[],
  code?: Pick<DetectedBarcode, 'value' | 'format'>,
): Promise<AddPhotosResult | null> {
  const record = getRecord(recordId)
  if (!record) return null
  const previous: RecordFields = {
    identifier: record.identifier,
    format: record.format,
    transcription: record.transcription,
  }

  const analyses = photos.map((p) => p.analysis)
  const { codes } = summarizeDraft(analyses)
  const chosen = record.identifier ? undefined : (code ?? codes[0])
  const otherCodes = codes
    .filter((c) => c.value !== chosen?.value && c.value !== record.identifier)
    .map((c) => c.value)
  const { text } = suggestFromPhotos(record, analyses).findings
  const applied: PhotoFindings = {
    ...(chosen && { code: { value: chosen.value, format: chosen.format } }),
    ...(text && { text }),
  }

  const stored: string[] = []
  for (const p of photos) stored.push(await storeAnalyzedPhoto(p.uri, p.analysis))
  addPhotos(recordId, stored)
  if (applied.code || applied.text) applyPhotoFindings(recordId, applied)

  return { photoUris: stored, applied, otherCodes, previous }
}
