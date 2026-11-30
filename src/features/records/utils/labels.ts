import type { CaptureRecord } from '../types'

export const toSingleLine = (text: string) => text.replace(/\s+/g, ' ').trim()

const NO_IDENTIFIER = 'No identifier'

export const displayIdentifier = (record: Pick<CaptureRecord, 'identifier'>) =>
  record.identifier || NO_IDENTIFIER
