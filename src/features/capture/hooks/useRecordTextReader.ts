import { useCallback, useState } from 'react'
import { Alert } from 'react-native'

import { applyPhotoFindings, getRecord, updateTranscription } from '@/features/records'
import { getSettings } from '@/features/settings'
import { notify } from '@/shared/device/haptics'

import { nativeLabelEngine } from '../services/nativeLabelEngine'
import type { LabelEngine } from '../types'

const PREVIEW_CHARS = 300

/**
 * Reads the label text of one of a record's photos again (e.g. OCR was off when it was taken, or
 * the recognition languages changed) and offers to replace or extend the transcription.
 */
export function useRecordTextReader(recordId: string, engine: LabelEngine = nativeLabelEngine) {
  const [busy, setBusy] = useState(false)

  const readText = useCallback(
    async (photoUri: string) => {
      setBusy(true)
      let result
      try {
        // Asked for explicitly: read text even if "Read text" is off on the camera
        result = await engine.analyze(photoUri, { readText: true, languages: getSettings().ocrLanguages })
      } catch (e) {
        console.error('Text recognition failed', e)
        notify('error')
        Alert.alert('Could not read the photo', e instanceof Error ? e.message : undefined)
        return
      } finally {
        setBusy(false)
      }

      const text = result.text?.trim() ?? ''
      if (!text) {
        notify('warning')
        Alert.alert('No text found', 'Try a sharper, closer photo of the label.')
        return
      }
      notify('success')

      const current = getRecord(recordId)?.transcription.trim() ?? ''
      const preview = text.length > PREVIEW_CHARS ? `${text.slice(0, PREVIEW_CHARS)}…` : text

      if (!current) {
        Alert.alert('Text found', preview, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Use text', onPress: () => updateTranscription(recordId, text) },
        ])
        return
      }
      if (current.includes(text)) {
        Alert.alert('Already in the transcription', 'The text read from this photo is already there.')
        return
      }
      Alert.alert('Text found', `${preview}\n\nReplace the current transcription or add this text to it?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add to end', onPress: () => applyPhotoFindings(recordId, { text }) },
        { text: 'Replace', style: 'destructive', onPress: () => updateTranscription(recordId, text) },
      ])
    },
    [engine, recordId],
  )

  return { readText, busy }
}
