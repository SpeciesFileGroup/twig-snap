import { create } from 'zustand'

import { createId } from '@/shared/utils/id'

import { MAX_PHOTOS_PER_RECORD } from './constants/photos'
import { SYNC_STATUS } from './constants/syncStatus'
import { deleteAllPhotos, deletePhoto } from './data/photoStorage'
import { recordsRepository } from './data/repository'
import type { CaptureRecord, NewRecord, RecordRemote, RecordSync } from './types'
import { checkDuplicate, type DuplicateVerdict } from './utils/duplicates'
import { mergeTranscription, orphanedPhotoUris } from './utils/photos'

type RecordsState = { records: CaptureRecord[] }

/**
 * In-memory view of the records table (newest first). Every mutation goes through the
 * functions below, which write to SQLite first and then update the store.
 */
export const useRecords = create<RecordsState>(() => ({ records: recordsRepository.listAll() }))

const records = () => useRecords.getState().records
const setRecords = (next: CaptureRecord[]) => useRecords.setState({ records: next })

export const getRecord = (id: string) => records().find((r) => r.id === id)

const PENDING: RecordSync = {
  status: SYNC_STATUS.pending,
  attempts: 0,
}

export type AddRecordResult = { verdict: DuplicateVerdict; record?: CaptureRecord }

export function addRecord(input: NewRecord, options: { allowDuplicates: boolean }): AddRecordResult {
  const verdict = checkDuplicate(input, records(), options.allowDuplicates)
  if (verdict !== 'new') return { verdict }

  const record: CaptureRecord = {
    ...input,
    id: createId(),
    createdAt: Date.now(),
    sync: PENDING,
  }

  recordsRepository.insert(record)
  setRecords([record, ...records()])
  return { verdict, record }
}

function updateRecord(id: string, change: (record: CaptureRecord) => CaptureRecord) {
  const current = getRecord(id)
  if (!current) return
  const next = change(current)
  recordsRepository.update(next)
  setRecords(records().map((r) => (r.id === id ? next : r)))
}

/**
 * Sync status after an edit. A record that changed has to be sent again (failed ones get their
 * attempts back), except once its collection object exists in TaxonWorks: the server never updates
 * existing records, so later edits stay on the device. New photos are always sent (see addPhotos).
 */
const resync = (r: CaptureRecord): RecordSync =>
  r.remote?.collectionObjectId != null || r.sync.status === SYNC_STATUS.pending ? r.sync : PENDING

/** Replaces the label transcription (typed by the user, or read again from a photo) */
export function updateTranscription(id: string, transcription: string) {
  updateRecord(id, (r) => ({ ...r, transcription, sync: resync(r) }))
}

/** Manual correction of the catalog identifier (e.g. a code read wrong, or typed from the label) */
export function updateIdentifier(id: string, identifier: string) {
  updateRecord(id, (r) => ({ ...r, identifier: identifier.trim(), sync: resync(r) }))
}

export type RecordFields = Pick<CaptureRecord, 'identifier' | 'format' | 'transcription'>

/** Puts back identifier, format and transcription saved earlier (undo of an automatic change) */
export function restoreRecordFields(id: string, fields: RecordFields) {
  updateRecord(id, (r) => ({ ...r, ...fields, sync: resync(r) }))
}

/** Other records already using this identifier (duplicates are allowed, but worth a warning) */
export const findIdentifierUses = (identifier: string, exceptId: string) =>
  records().filter((r) => r.id !== exceptId && r.identifier === identifier.trim())

function cleanUpPhotos(removed: readonly string[]) {
  orphanedPhotoUris(removed, records()).forEach(deletePhoto)
}

/** Adds photos after the existing ones; extra photos beyond the limit are discarded */
export function addPhotos(id: string, photos: readonly string[]) {
  const record = getRecord(id)
  if (!record) return
  const room = Math.max(0, MAX_PHOTOS_PER_RECORD - record.photos.length)
  const kept = photos.slice(0, room)
  cleanUpPhotos(photos.slice(room))
  if (!kept.length) return
  // New photos are uploaded even when the collection object is already in TaxonWorks (appended)
  updateRecord(id, (r) => ({ ...r, photos: [...r.photos, ...kept], sync: PENDING }))
}

export function removePhoto(id: string, uri: string) {
  const record = getRecord(id)
  const removed = record?.photos.filter((p) => p === uri) ?? []
  if (!removed.length) return
  updateRecord(id, (r) => ({ ...r, photos: r.photos.filter((p) => p !== uri), sync: resync(r) }))
  cleanUpPhotos(removed)
}

export type PhotoFindings = {
  code?: {
    value: string
    format: string
  }
  text?: string
}

/** Applies what was read on a photo added later (e.g. the labels after a specimen photo) */
export function applyPhotoFindings(id: string, { code, text }: PhotoFindings) {
  updateRecord(id, (r) => {
    const next = { ...r, sync: resync(r) }
    if (code && !r.identifier) {
      next.identifier = code.value
      next.format = code.format
    }
    if (text) next.transcription = mergeTranscription(r.transcription, text)
    return next
  })
}

export function deleteRecord(id: string) {
  const record = getRecord(id)
  if (!record) return
  recordsRepository.delete(id)
  setRecords(records().filter((r) => r.id !== id))
  cleanUpPhotos(record.photos)
}

export function deleteAllRecords() {
  recordsRepository.deleteAll()
  deleteAllPhotos()
  setRecords([])
}

export const isSyncable = (r: CaptureRecord) => r.photos.length > 0

export const isSynced = (r: CaptureRecord) => r.sync.status === SYNC_STATUS.synced

export const isAwaitingSync = (r: CaptureRecord) => !isSynced(r) && isSyncable(r)

export const listPendingRecords = (maxAttempts: number) =>
  records().filter((r) => isAwaitingSync(r) && r.sync.attempts < maxAttempts)

/** Progress of an upload, saved after every photo; doesn't change the sync status */
export function saveRecordRemote(id: string, remote: RecordRemote) {
  updateRecord(id, (r) => ({ ...r, remote }))
}

export function markRecordSynced(id: string, at = Date.now()) {
  updateRecord(id, (r) => ({
    ...r,
    sync: {
      status: SYNC_STATUS.synced,
      attempts: r.sync.attempts + 1,
      syncedAt: at,
    },
  }))
}

export function markRecordFailed(id: string, error: string) {
  updateRecord(id, (r) => ({
    ...r,
    sync: { status: SYNC_STATUS.failed, attempts: r.sync.attempts + 1, error },
  }))
}

export function retryRecordSync(id: string) {
  updateRecord(id, (r) => (r.sync.status === SYNC_STATUS.failed ? { ...r, sync: PENDING } : r))
}
