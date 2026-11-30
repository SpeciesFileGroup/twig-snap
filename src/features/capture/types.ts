export type DetectedBarcode = {
  /** Decoded value, e.g. the catalog number */
  value: string
  /** Format name, e.g. "QRCode" or "Code128" (the native module's canonical names) */
  format: string
}

export type LabelAnalysis = {
  /** Size of the analyzed image (to downscale the stored copy) */
  width: number
  height: number
  barcodes: DetectedBarcode[]
  /** Label text; present when text recognition was requested */
  text?: string
}

export type AnalyzeOptions = {
  readText: boolean
  /** Look for barcodes / QR codes (default true) */
  readBarcodes?: boolean
  /** Recognition languages (only used by engines that need them) */
  languages: string[]
}

/**
 * Reads a label photo: barcodes and, optionally, its text.
 * The on-device engine is the default; a server/cloud engine can implement the same contract.
 */
export interface LabelEngine {
  analyze(imageUri: string, options: AnalyzeOptions): Promise<LabelAnalysis>
}

/** Where a draft photo came from: camera files are the app's own (temporary), gallery ones are not */
export type PhotoSource = 'camera' | 'gallery'

/** A photo of the collection object being created, ready to be stored */
export type DraftPhotoInput = {
  uri: string
  /** Result of the analysis; for photos taken with both readers off, only the image size */
  analysis: LabelAnalysis
}

export type DraftSummary = {
  /** Distinct codes found across the photos, in the order they were found */
  codes: DetectedBarcode[]
  /** Transcription merged from all the photos, or undefined when no text was read */
  transcription?: string
}
