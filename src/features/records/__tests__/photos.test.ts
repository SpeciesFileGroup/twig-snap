import type { CaptureRecord } from '../types'
import { extensionOf, mergeTranscription, orphanedPhotoUris } from '../utils/photos'

const withPhotos = (...photos: string[]) => ({ photos }) as CaptureRecord

describe('orphanedPhotoUris', () => {
  it('returns files no remaining record uses', () => {
    expect(orphanedPhotoUris(['a', 'b'], [withPhotos('b', 'c')])).toEqual(['a'])
  })

  it('keeps a photo shared with another record (one record per code in the photo)', () => {
    expect(orphanedPhotoUris(['a'], [withPhotos('a')])).toEqual([])
  })

  it('lists each file once', () => {
    expect(orphanedPhotoUris(['a', 'a'], [])).toEqual(['a'])
  })
})

describe('mergeTranscription', () => {
  it('uses the new text when there was none', () => {
    expect(mergeTranscription('  ', ' MEXICO ')).toBe('MEXICO')
  })

  it('appends as a new paragraph', () => {
    expect(mergeTranscription('MEXICO', 'leg. Smith')).toBe('MEXICO\n\nleg. Smith')
  })

  it('ignores empty additions', () => {
    expect(mergeTranscription('MEXICO', ' ')).toBe('MEXICO')
  })
})

describe('extensionOf', () => {
  it('keeps the original file type', () => {
    expect(extensionOf('file:///cache/ImagePicker/ABC.HEIC')).toBe('heic')
    expect(extensionOf('file:///cache/photo.jpeg?x=1')).toBe('jpeg')
  })

  it('defaults to jpg when the URI has no extension', () => {
    expect(extensionOf('content://media/external/images/42')).toBe('jpg')
  })
})
