export const MAX_PHOTOS_PER_RECORD = 10

export const PHOTO_QUALITY = {
  original: 'original',
  reduced: 'reduced',
} as const

export type PhotoQuality = (typeof PHOTO_QUALITY)[keyof typeof PHOTO_QUALITY]
