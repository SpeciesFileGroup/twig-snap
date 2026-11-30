import LabelAnalyzer from '@modules/label-analyzer'

import { assembleText, boundingBox } from '@/features/ocr'

import type { LabelEngine } from '../types'

/** Lines lying on a barcode (plus this margin) are not part of the transcription */
const BARCODE_MARGIN = 0.1

/**
 * On-device engine backed by the local `label-analyzer` Expo module:
 * Google ML Kit on Android, Apple Vision on iOS. One native call per photo.
 */
export const nativeLabelEngine: LabelEngine = {
  async analyze(imageUri, { readText, readBarcodes = true, languages }) {
    const result = await LabelAnalyzer.analyze({
      uri: imageUri,
      barcodes: readBarcodes,
      text: readText,
      languages,
    })

    const barcodes = result.barcodes.map((b) => ({ value: b.text, format: b.format }))
    const zones = result.barcodes
      .filter((b) => b.corners.length)
      .map((b) => boundingBox(b.corners, BARCODE_MARGIN))

    return {
      width: result.width,
      height: result.height,
      barcodes,
      text: readText ? assembleText(result.lines, zones) : undefined,
    }
  },
}
