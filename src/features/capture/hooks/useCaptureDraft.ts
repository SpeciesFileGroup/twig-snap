import { useCallback, useRef, useState } from 'react'

import { deletePhoto } from '@/features/records'
import { getSettings } from '@/features/settings'
import { createId } from '@/shared/utils/id'

import { nativeLabelEngine } from '../services/nativeLabelEngine'
import type { DraftPhotoInput, LabelAnalysis, LabelEngine, PhotoSource } from '../types'
import { unanalyzed } from '../utils/draftSummary'

export type DraftPhotoStatus = 'analyzing' | 'done' | 'skipped' | 'failed'

export type DraftPhoto = {
  id: string
  uri: string
  width: number
  height: number
  source: PhotoSource
  readText: boolean
  readBarcodes: boolean
  status: DraftPhotoStatus
  analysis?: LabelAnalysis
}

export type NewDraftPhoto = Pick<
  DraftPhoto,
  'uri' | 'width' | 'height' | 'source' | 'readText' | 'readBarcodes'
>

/** Camera photos live in the cache only until the record is created or the draft discarded */
const discardTemp = (photos: readonly DraftPhoto[]) =>
  photos.filter((p) => p.source === 'camera').forEach((p) => deletePhoto(p.uri))

/**
 * Photos of the collection object being created. Each one is analyzed in the background as soon as
 * it is added (one at a time), with the readers chosen when it was taken, so creating the record
 * doesn't have to wait for all of them.
 */
export function useCaptureDraft(engine: LabelEngine = nativeLabelEngine) {
  const [photos, setPhotosState] = useState<DraftPhoto[]>([])
  // Latest list, readable right after awaiting the queue (before a re-render)
  const current = useRef<DraftPhoto[]>([])
  const queue = useRef<Promise<void>>(Promise.resolve())

  const setPhotos = useCallback((change: (prev: DraftPhoto[]) => DraftPhoto[]) => {
    current.current = change(current.current)
    setPhotosState(current.current)
  }, [])

  const patch = useCallback(
    (id: string, values: Partial<DraftPhoto>) =>
      setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, ...values } : p))),
    [setPhotos],
  )

  const analyze = useCallback(
    async (photo: DraftPhoto) => {
      // Removed while waiting in the queue
      if (!current.current.some((p) => p.id === photo.id)) return
      try {
        const analysis = await engine.analyze(photo.uri, {
          readText: photo.readText,
          readBarcodes: photo.readBarcodes,
          languages: getSettings().ocrLanguages,
        })
        patch(photo.id, { status: 'done', analysis })
      } catch (e) {
        console.error('Photo analysis failed', e)
        patch(photo.id, { status: 'failed' })
      }
    },
    [engine, patch],
  )

  const add = useCallback(
    (added: readonly NewDraftPhoto[]) => {
      const next: DraftPhoto[] = added.map((p) => ({
        ...p,
        id: createId(),
        status: p.readText || p.readBarcodes ? 'analyzing' : 'skipped',
      }))
      setPhotos((prev) => [...prev, ...next])
      for (const photo of next) {
        if (photo.status === 'analyzing') queue.current = queue.current.then(() => analyze(photo))
      }
    },
    [analyze, setPhotos],
  )

  /** Analyzes a photo whose analysis failed again, with the readers it was taken with */
  const retry = useCallback(
    (id: string) => {
      const photo = current.current.find((p) => p.id === id)
      if (!photo || photo.status !== 'failed') return
      patch(id, { status: 'analyzing' })
      queue.current = queue.current.then(() => analyze(photo))
    },
    [analyze, patch],
  )

  const remove = useCallback(
    (id: string) => {
      const photo = current.current.find((p) => p.id === id)
      if (!photo) return
      setPhotos((prev) => prev.filter((p) => p.id !== id))
      discardTemp([photo])
    },
    [setPhotos],
  )

  /** Waits for pending analyses and returns the photos ready to be stored, in order */
  const finish = useCallback(async (): Promise<DraftPhotoInput[]> => {
    await queue.current
    return current.current.map((p) => ({
      uri: p.uri,
      analysis: p.analysis ?? unanalyzed(p.width, p.height),
    }))
  }, [])

  /** Empties the draft, deleting the temporary camera files (a created record keeps its own copies) */
  const clear = useCallback(() => {
    discardTemp(current.current)
    setPhotos(() => [])
  }, [setPhotos])

  // No cleanup on unmount: leaving with photos always goes through `clear` (discard or record
  // created), and an unmount cleanup also runs on Fast Refresh in development, deleting the files of
  // photos still in the draft. Leftovers in the cache (e.g. the app killed) are cleared by the system.

  return {
    photos,
    analyzing: photos.some((p) => p.status === 'analyzing'),
    add,
    retry,
    remove,
    finish,
    clear,
  }
}
