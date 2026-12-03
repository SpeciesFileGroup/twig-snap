import type { SyncStatus } from './constants/syncStatus'

export type { SyncStatus }

export type RecordSync = {
  status: SyncStatus
  attempts: number
  error?: string
  syncedAt?: number
}

export type RecordRemote = {
  serverUrl: string
  projectId: number
  compositionId: number
  collectionObjectId?: number
  photos: Record<string, { imageId: number; depictionId: number | null }>
  ignored: string[]
}

/**
 * One captured specimen: the catalog identifier read from its barcode plus, for photos,
 * the label image and its transcription (future buffered collecting event).
 */
export type CaptureRecord = {
  id: string
  identifier: string
  format: string
  createdAt: number
  /** URIs of the photos, in order, in the app's documents (see data/photoStorage) */
  photos: string[]
  /** Verbatim label text, read from the photos or typed; '' when there is none */
  transcription: string
  sync: RecordSync
  remote?: RecordRemote
}

export type NewRecord = Omit<CaptureRecord, 'id' | 'createdAt' | 'sync' | 'remote'>
