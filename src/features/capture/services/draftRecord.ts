import { addRecord, type CaptureRecord, deletePhoto } from '@/features/records'

import type { DetectedBarcode, DraftPhotoInput } from '../types'
import { storeAnalyzedPhoto } from './storePhoto'
import { summarizeDraft } from '../utils/draftSummary'

/**
 * Creates the record of a collection object from all its photos (in order) and the identifier the
 * user settled on. Returns undefined when the identifier is already registered and duplicates are
 * not allowed.
 */
export async function createRecordFromDraft(
  photos: readonly DraftPhotoInput[],
  code: Pick<DetectedBarcode, 'value' | 'format'> | undefined,
  { allowDuplicates }: { allowDuplicates: boolean },
): Promise<CaptureRecord | undefined> {
  const { transcription } = summarizeDraft(photos.map((p) => p.analysis))
  const stored: string[] = []
  for (const p of photos) stored.push(await storeAnalyzedPhoto(p.uri, p.analysis))

  const { record } = addRecord(
    {
      identifier: code?.value ?? '',
      format: code?.format ?? '',
      photos: stored,
      transcription: transcription ?? '',
    },
    { allowDuplicates },
  )
  if (!record) stored.forEach((uri) => deletePhoto(uri))
  return record
}
