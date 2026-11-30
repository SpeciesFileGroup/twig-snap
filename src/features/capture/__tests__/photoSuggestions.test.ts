import type { LabelAnalysis } from '../types'
import { describeFindings, suggestFromPhotos } from '../utils/photoSuggestions'

const analysis = (codes: string[], text?: string): LabelAnalysis => ({
  width: 1,
  height: 1,
  barcodes: codes.map((value) => ({ value, format: 'QRCode' })),
  ...(text !== undefined && { text }),
})

describe('suggestFromPhotos', () => {
  it('offers the code and text of a label photo added to a specimen-only record', () => {
    const result = suggestFromPhotos({ identifier: '', transcription: '' }, [analysis(['INHS 1'], 'MEXICO')])
    expect(result).toEqual({
      findings: { code: { value: 'INHS 1', format: 'QRCode' }, text: 'MEXICO' },
      otherCodes: [],
    })
  })

  it('never replaces an existing identifier, but reports a different code', () => {
    const result = suggestFromPhotos({ identifier: 'INHS 1', transcription: '' }, [
      analysis(['INHS 1', 'INHS 2']),
    ])
    expect(result).toEqual({ findings: {}, otherCodes: ['INHS 2'] })
  })

  it('uses the first code and reports the rest', () => {
    const result = suggestFromPhotos({ identifier: '', transcription: '' }, [
      analysis(['A']),
      analysis(['B', 'A']),
    ])
    expect(result.findings.code?.value).toBe('A')
    expect(result.otherCodes).toEqual(['B'])
  })

  it('skips text that is already in the transcription', () => {
    const result = suggestFromPhotos({ identifier: 'A', transcription: 'MEXICO\n\nleg. Smith' }, [
      analysis([], 'leg. Smith'),
      analysis([], 'det. Jones'),
    ])
    expect(result.findings).toEqual({ text: 'det. Jones' })
  })

  it('suggests nothing for a photo without code or text', () => {
    expect(suggestFromPhotos({ identifier: '', transcription: '' }, [analysis([], '')])).toEqual({
      findings: {},
      otherCodes: [],
    })
  })
})

describe('describeFindings', () => {
  it('summarizes what was applied', () => {
    expect(describeFindings({ code: { value: 'A1', format: 'QRCode' }, text: 'x' }, [])).toBe(
      'Identifier set to A1, label text added',
    )
    expect(describeFindings({ text: 'x' }, [])).toBe('Label text added')
  })

  it('reports a different code that was not applied', () => {
    expect(describeFindings({}, ['B2'])).toBe('Different code found: B2 (not applied)')
  })

  it('falls back to a plain confirmation', () => {
    expect(describeFindings({}, [])).toBe('Photo added')
  })
})
