import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert } from 'react-native'

import { type CaptureRecord, findIdentifierUses, removePhoto, restoreRecordFields } from '@/features/records'
import { getSettings } from '@/features/settings'
import { showToast } from '@/shared/components'
import { notify } from '@/shared/device/haptics'

import type { useCaptureDraft } from './useCaptureDraft'
import { addPhotosToRecord } from '../services/addPhotosToRecord'
import { createRecordFromDraft } from '../services/draftRecord'
import type { DraftPhotoInput, DetectedBarcode } from '../types'
import { summarizeDraft } from '../utils/draftSummary'
import { describeFindings } from '../utils/photoSuggestions'

type Code = Pick<DetectedBarcode, 'value' | 'format'>

type Options = {
  draft: ReturnType<typeof useCaptureDraft>
  /** Adds the photos to this record instead of creating one */
  recordId?: string
  target?: CaptureRecord
  /** Called once the photos are saved, right before leaving the screen */
  allowLeave: () => void
}

/**
 * Saving the draft: waits for the photos' analysis, asks which code identifies the collection object
 * when there are several, warns about an identifier already registered, then creates the record (or adds
 * the photos to `recordId`) and leaves the screen.
 */
export function useSaveDraft({ draft, recordId, target, allowLeave }: Options) {
  const [busy, setBusy] = useState<string | null>(null)
  // Several different codes found: the user picks the identifier
  const [choices, setChoices] = useState<DetectedBarcode[] | null>(null)
  const ready = useRef<DraftPhotoInput[]>([])
  const adding = !!recordId

  const leave = () => {
    allowLeave()
    draft.clear()
    router.back()
  }

  const create = async (code: Code | undefined, allowDuplicates: boolean) => {
    setBusy('Creating record…')
    let record
    try {
      record = await createRecordFromDraft(ready.current, code, { allowDuplicates })
    } catch (e) {
      console.error('Could not create record', e)
      setBusy(null)
      notify('error')
      Alert.alert('Could not create the record', e instanceof Error ? e.message : undefined)
      return
    }
    setBusy(null)
    if (!record) return

    // No toast: the review step already confirmed it, and the new record shows at the top of the list
    notify('success')
    leave()
  }

  const addToRecord = async (id: string, code: Code | undefined) => {
    setBusy('Adding photos…')
    let result
    try {
      result = await addPhotosToRecord(id, ready.current, code)
    } catch (e) {
      console.error('Could not add photos', e)
      setBusy(null)
      notify('error')
      Alert.alert('Could not add the photos', e instanceof Error ? e.message : undefined)
      return
    }
    setBusy(null)
    if (!result) {
      Alert.alert('Record not found', 'It may have been deleted.')
      return
    }

    const { applied, otherCodes, previous, photoUris } = result
    const changed = !!(applied.code || applied.text)
    notify(otherCodes.length && !changed ? 'warning' : 'success')
    leave()
    const n = photoUris.length
    const what = changed || otherCodes.length ? ` · ${describeFindings(applied, otherCodes)}` : ''
    showToast(`${n} ${n === 1 ? 'photo' : 'photos'} added${what}`, {
      label: 'Undo',
      onPress: () => {
        photoUris.forEach((uri) => removePhoto(id, uri))
        if (changed) restoreRecordFields(id, previous)
      },
    })
  }

  /** Asks before registering an identifier twice, unless duplicates are allowed in Settings */
  const commit = (code: Code | undefined) => {
    const { allowDuplicates } = getSettings()
    const save = (allow: boolean) => (recordId ? void addToRecord(recordId, code) : void create(code, allow))
    const taken =
      !!code &&
      !allowDuplicates &&
      findIdentifierUses(code.value, recordId ?? '').some((r) => r.format === code.format)
    if (!taken) {
      save(allowDuplicates)
      return
    }
    Alert.alert('Already registered', `${code.value} is already in the list.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: adding ? 'Use anyway' : 'Create anyway', onPress: () => save(true) },
    ])
  }

  const save = async () => {
    if (!draft.photos.length || busy) return
    if (draft.analyzing) setBusy('Analyzing photos…')
    ready.current = await draft.finish()
    setBusy(null)
    const { codes } = summarizeDraft(ready.current.map((p) => p.analysis))
    // A record that already has an identifier keeps it: other codes are only reported
    if (target?.identifier) commit(undefined)
    else if (codes.length > 1) setChoices(codes)
    else commit(codes[0])
  }

  return {
    /** Progress message while saving */
    busy,
    save,
    /** Codes to choose the identifier from, while the choice is open */
    choices,
    chooseCode: commit,
    closeChoices: () => setChoices(null),
  }
}
