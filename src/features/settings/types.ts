import type { CaptureAspect } from '@/shared/device/camera'

/** How photos are stored: as captured, or downscaled to save space */
export type PhotoQuality = 'original' | 'reduced'

/**
 * Persisted preferences. `serverUrl` is the template's; the app adds its own fields below (and their
 * defaults in DEFAULT_SETTINGS). Never store secrets here: tokens stay in memory.
 */
export type Settings = {
  /** Normalized TaxonWorks server URL, e.g. https://sfg.taxonworks.org. Null until configured. */
  serverUrl: string | null
  // Capture
  allowDuplicates: boolean
  /** Apple Vision locales (iOS only; ML Kit's Latin model on Android needs no language) */
  ocrLanguages: string[]
  photoQuality: PhotoQuality
  /** Camera toggles of the new-record screen, remembered between captures */
  captureReadText: boolean
  captureReadBarcodes: boolean
  /** Flash on for capture photos (the torch is never remembered) */
  captureFlash: boolean
  /**
   * Photo aspect (width:height, portrait): "full" matches the phone screen, "3:4" is the whole sensor
   * frame; the others are crops.
   */
  captureAspect: CaptureAspect
}

export const DEFAULT_SETTINGS: Settings = {
  serverUrl: null,
  allowDuplicates: false,
  ocrLanguages: ['en-US', 'es-ES'],
  photoQuality: 'original',
  captureReadText: true,
  captureReadBarcodes: true,
  captureFlash: false,
  captureAspect: 'full',
}
