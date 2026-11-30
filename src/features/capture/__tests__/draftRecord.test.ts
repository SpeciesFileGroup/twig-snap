import { addRecord, deletePhoto } from '@/features/records'

import { createRecordFromDraft } from '../services/draftRecord'
import type { LabelAnalysis } from '../types'
import { unanalyzed } from '../utils/draftSummary'

jest.mock('@/features/records', () => ({
  addRecord: jest.fn(() => ({ verdict: 'new', record: { id: 'r' } })),
  deletePhoto: jest.fn(),
  savePhotoCopy: jest.fn(async (uri: string) => uri.replace('/tmp/', '/photos/')),
  mergeTranscription: jest.requireActual('@/features/records/utils/photos').mergeTranscription,
}))
jest.mock('@/features/settings', () => ({ getSettings: () => ({ photoQuality: 'original' }) }))

const analysis = (partial: Partial<LabelAnalysis>): LabelAnalysis => ({
  width: 100,
  height: 50,
  barcodes: [],
  ...partial,
})

beforeEach(() => jest.clearAllMocks())

describe('createRecordFromDraft', () => {
  const photos = [
    { uri: 'file:///tmp/specimen.jpg', analysis: unanalyzed(4000, 3000) },
    {
      uri: 'file:///tmp/label.jpg',
      analysis: analysis({
        barcodes: [{ value: 'A1', format: 'QRCode' }],
        text: 'MEXICO',
      }),
    },
  ]

  it('creates a single record with every photo, in order', async () => {
    const record = await createRecordFromDraft(
      photos,
      { value: 'A1', format: 'QRCode' },
      {
        allowDuplicates: false,
      },
    )

    expect(record).toEqual({ id: 'r' })
    expect(addRecord).toHaveBeenCalledTimes(1)
    expect(addRecord).toHaveBeenCalledWith(
      {
        identifier: 'A1',
        format: 'QRCode',
        photos: ['file:///photos/specimen.jpg', 'file:///photos/label.jpg'],
        transcription: 'MEXICO',
      },
      { allowDuplicates: false },
    )
  })

  it('creates a record without identifier when no code was chosen', async () => {
    await createRecordFromDraft(photos.slice(0, 1), undefined, { allowDuplicates: false })
    expect(addRecord).toHaveBeenCalledWith(
      expect.objectContaining({ identifier: '', format: '', transcription: '' }),
      expect.anything(),
    )
  })

  it('deletes the stored copies when the identifier is rejected as a duplicate', async () => {
    jest.mocked(addRecord).mockReturnValueOnce({ verdict: 'duplicate' })
    const record = await createRecordFromDraft(
      photos,
      { value: 'A1', format: 'QRCode' },
      {
        allowDuplicates: false,
      },
    )
    expect(record).toBeUndefined()
    expect(deletePhoto).toHaveBeenCalledWith('file:///photos/specimen.jpg')
    expect(deletePhoto).toHaveBeenCalledWith('file:///photos/label.jpg')
  })
})
