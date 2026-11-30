import { NativeModule, requireNativeModule } from 'expo'

import type { AnalyzeOptions, AnalyzeResult } from './LabelAnalyzer.types'

declare class LabelAnalyzerModule extends NativeModule<{}> {
  /** Barcodes + label text from an image, on device (ML Kit on Android, Apple Vision on iOS) */
  analyze(options: AnalyzeOptions): Promise<AnalyzeResult>
}

export default requireNativeModule<LabelAnalyzerModule>('LabelAnalyzer')
