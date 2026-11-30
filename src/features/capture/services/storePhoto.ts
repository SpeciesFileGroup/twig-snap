import { savePhotoCopy } from '@/features/records'
import { getSettings } from '@/features/settings'

import type { LabelAnalysis } from '../types'

/** Keeps a copy of an analyzed photo (quality from Settings); returns its URI */
export const storeAnalyzedPhoto = (uri: string, analysis: LabelAnalysis): Promise<string> =>
  savePhotoCopy(uri, analysis.width, analysis.height, getSettings().photoQuality)
