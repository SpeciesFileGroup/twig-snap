import { addPhotos, applyPhotoFindings, getRecord } from '@/features/records'

import { addPhotosToRecord } from '../services/addPhotosToRecord'
import type { LabelAnalysis } from '../types'

jest.mock('@/features/records', () => ({
  addPhotos: jest.fn(),
  applyPhotoFindings: jest.fn(),
  getRecord: jest.fn(),
  savePhotoCopy: jest.fn(async (uri: string) => `file:///photos/${uri}`),
  mergeTranscription: jest.requireActual('@/features/records/utils/photos').mergeTranscription,
}))
jest.mock('@/features/settings', () => ({ getSettings: () => ({ photoQuality: 'original' }) }))

const photo = (uri: string, analysis: Partial<LabelAnalysis> = {}) => ({
  uri,
  analysis: { width: 10, height: 10, barcodes: [], ...analysis },
})

const specimenOnly = { id: 'r1', identifier: '', format: '', transcription: '', photos: ['a'] }

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(getRecord).mockReturnValue(specimenOnly as never)
})

describe('addPhotosToRecord', () => {
  it('applies the code and text of a label photo added to a specimen-only record', async () => {
    const result = await addPhotosToRecord('r1', [
      photo('label.jpg', {
        barcodes: [{ value: 'INHS 1', format: 'QRCode' }],
        text: 'MEXICO',
      }),
    ])

    expect(addPhotos).toHaveBeenCalledWith('r1', ['file:///photos/label.jpg'])
    expect(applyPhotoFindings).toHaveBeenCalledWith('r1', {
      code: { value: 'INHS 1', format: 'QRCode' },
      text: 'MEXICO',
    })
    expect(result).toMatchObject({
      photoUris: ['file:///photos/label.jpg'],
      otherCodes: [],
      previous: { identifier: '', format: '' },
    })
  })

  it('uses the code the user chose when the photos show several', async () => {
    const result = await addPhotosToRecord(
      'r1',
      [
        photo('a.jpg', { barcodes: [{ value: 'A', format: 'QRCode' }] }),
        photo('b.jpg', { barcodes: [{ value: 'B', format: 'QRCode' }] }),
      ],
      { value: 'B', format: 'QRCode' },
    )
    expect(result?.applied.code).toEqual({ value: 'B', format: 'QRCode' })
    expect(result?.otherCodes).toEqual(['A'])
  })

  it('never replaces an identifier the record already has', async () => {
    jest.mocked(getRecord).mockReturnValue({ ...specimenOnly, identifier: 'X1' } as never)
    const result = await addPhotosToRecord('r1', [
      photo('a.jpg', {
        barcodes: [
          { value: 'X1', format: 'QRCode' },
          { value: 'Y2', format: 'QRCode' },
        ],
      }),
    ])
    expect(result?.applied.code).toBeUndefined()
    expect(result?.otherCodes).toEqual(['Y2'])
  })

  it('changes nothing for a photo that shows nothing new', async () => {
    const result = await addPhotosToRecord('r1', [photo('x.jpg')])
    expect(addPhotos).toHaveBeenCalled()
    expect(applyPhotoFindings).not.toHaveBeenCalled()
    expect(result?.applied).toEqual({})
  })

  it('does nothing for a record that no longer exists', async () => {
    jest.mocked(getRecord).mockReturnValue(undefined)
    expect(await addPhotosToRecord('gone', [photo('a.jpg')])).toBeNull()
    expect(addPhotos).not.toHaveBeenCalled()
  })
})
