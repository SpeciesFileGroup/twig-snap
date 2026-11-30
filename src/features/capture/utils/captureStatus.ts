type Input = {
  /** Distinct codes found in the photos so far */
  codes: readonly { value: string }[]
  limitReached: boolean
  limit: number
  /** Photos go to an existing record */
  adding: boolean
  photoCount: number
  /** Identifier of the record photos are added to */
  targetIdentifier?: string
}

export type CaptureStatus = {
  /** Empty when there is nothing to show */
  text: string
  tone: 'normal' | 'warning'
  /** The text is about codes found (shown with the codes icon) */
  aboutCodes: boolean
}

/** Floating pill at the top of the camera: the limit, else the code found, else which record photos go to */
export function captureStatus({
  codes,
  limitReached,
  limit,
  adding,
  photoCount,
  targetIdentifier,
}: Input): CaptureStatus {
  if (limitReached) return { text: `Photo limit reached (${limit})`, tone: 'warning', aboutCodes: false }
  if (codes.length === 1 && codes[0]!.value)
    return { text: codes[0]!.value, tone: 'normal', aboutCodes: true }
  if (codes.length > 1) return { text: `${codes.length} codes`, tone: 'normal', aboutCodes: true }
  if (adding && !photoCount)
    return { text: `Adding to ${targetIdentifier || 'this record'}`, tone: 'normal', aboutCodes: false }
  return { text: '', tone: 'normal', aboutCodes: false }
}
