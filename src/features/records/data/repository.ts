import { getDatabase } from '@/db/client'
import { fileNameOf } from '@/shared/utils/fileName'

import { photoUri } from './photoStorage'
import { isSyncStatus, SYNC_STATUS } from '../constants/syncStatus'
import type { CaptureRecord, RecordRemote } from '../types'

type Row = {
  id: string
  identifier: string
  format: string
  created_at: number
  photos: string
  transcription: string
  sync_status: string
  sync_error: string | null
  sync_attempts: number
  synced_at: number | null
  remote: string | null
}

const parsePhotos = (json: string): string[] => (JSON.parse(json) as string[]).map(photoUri)

const serializePhotos = (photos: string[]) => JSON.stringify(photos.map(fileNameOf))

const fromRow = (r: Row): CaptureRecord => ({
  id: r.id,
  identifier: r.identifier,
  format: r.format,
  createdAt: r.created_at,
  photos: parsePhotos(r.photos),
  transcription: r.transcription,
  sync: {
    status: isSyncStatus(r.sync_status) ? r.sync_status : SYNC_STATUS.pending,
    attempts: r.sync_attempts,
    error: r.sync_error ?? undefined,
    syncedAt: r.synced_at ?? undefined,
  },
  remote: r.remote ? (JSON.parse(r.remote) as RecordRemote) : undefined,
})

export const recordsRepository = {
  listAll(): CaptureRecord[] {
    return getDatabase().getAllSync<Row>('SELECT * FROM records ORDER BY created_at DESC').map(fromRow)
  },

  insert(record: CaptureRecord) {
    getDatabase().runSync(
      `INSERT INTO records (id, identifier, format, created_at, photos, transcription, sync_status, sync_error, sync_attempts, synced_at, remote)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      record.id,
      record.identifier,
      record.format,
      record.createdAt,
      serializePhotos(record.photos),
      record.transcription,
      record.sync.status,
      record.sync.error ?? null,
      record.sync.attempts,
      record.sync.syncedAt ?? null,
      record.remote ? JSON.stringify(record.remote) : null,
    )
  },

  update(record: CaptureRecord) {
    getDatabase().runSync(
      `UPDATE records
       SET identifier = ?, format = ?, photos = ?, transcription = ?, sync_status = ?, sync_error = ?, sync_attempts = ?, synced_at = ?, remote = ?
       WHERE id = ?`,
      record.identifier,
      record.format,
      serializePhotos(record.photos),
      record.transcription,
      record.sync.status,
      record.sync.error ?? null,
      record.sync.attempts,
      record.sync.syncedAt ?? null,
      record.remote ? JSON.stringify(record.remote) : null,
      record.id,
    )
  },

  delete(id: string) {
    getDatabase().runSync('DELETE FROM records WHERE id = ?', id)
  },

  deleteAll() {
    getDatabase().runSync('DELETE FROM records')
  },
}
