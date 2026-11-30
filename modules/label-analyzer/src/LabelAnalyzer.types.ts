export type Point = { x: number; y: number }
export type Box = { x: number; y: number; w: number; h: number }

export type AnalyzeOptions = {
  /** file:// (or content:// on Android) URI of the image */
  uri: string
  barcodes?: boolean
  text?: boolean
  /** Longest side of the image that is analyzed (default 4096) */
  maxSide?: number
  /** Apple Vision locales, e.g. ['en-US', 'es-ES']. Ignored by ML Kit (Latin script model). */
  languages?: string[]
}

export type AnalyzedBarcode = { text: string; format: string; corners: Point[] }

export type AnalyzedLine = {
  text: string
  confidence?: number
  box: Box
  /** ML Kit text block index (Android only) */
  block?: number
}

export type AnalyzeResult = {
  engine: 'mlkit' | 'apple-vision'
  /** Size of the analyzed (oriented, possibly downscaled) image; coordinates are in these pixels */
  width: number
  height: number
  ms: number
  barcodes: AnalyzedBarcode[]
  /** Which view of the photo found the barcodes: full image, blurred (iOS only), half size, quadrants, or none */
  barcodePass: 'full' | 'smoothed' | 'half' | 'tiles' | 'none'
  lines: AnalyzedLine[]
}
