import type { LabelAnalysis } from '../types'
import { summarizeDraft, unanalyzed } from '../utils/draftSummary'

// Only the transcription merge is needed from records (its store would open the database)
jest.mock('@/features/records', () => ({
  mergeTranscription: jest.requireActual('@/features/records/utils/photos').mergeTranscription,
}))

const analysis = (partial: Partial<LabelAnalysis>): LabelAnalysis => ({
  width: 100,
  height: 50,
  barcodes: [],
  ...partial,
})

describe('summarizeDraft', () => {
  it('lists each distinct code once, in the order found', () => {
    const { codes } = summarizeDraft([
      analysis({ barcodes: [{ value: 'A1', format: 'QRCode' }] }),
      analysis({
        barcodes: [
          { value: 'A1', format: 'QRCode' },
          { value: 'B2', format: 'Code128' },
          { value: '', format: 'QRCode' },
        ],
      }),
    ])
    expect(codes.map((c) => c.value)).toEqual(['A1', 'B2'])
  })

  it('merges the label text of all photos, without repeating it', () => {
    const { transcription } = summarizeDraft([
      unanalyzed(10, 10),
      analysis({ text: 'MEXICO' }),
      analysis({ text: ' MEXICO ' }),
      analysis({ text: 'leg. Smith' }),
    ])
    expect(transcription).toBe('MEXICO\n\nleg. Smith')
  })

  it('has no transcription when no text was read', () => {
    expect(summarizeDraft([unanalyzed(10, 10), analysis({ text: ' ' })]).transcription).toBe(undefined)
  })
})
