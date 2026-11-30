import { captureStatus } from '../utils/captureStatus'

const base = { codes: [], limitReached: false, limit: 10, adding: false, photoCount: 0 }

describe('captureStatus', () => {
  it('shows nothing for a new record without codes', () => {
    expect(captureStatus(base).text).toBe('')
  })

  it('shows the code found, or how many', () => {
    expect(captureStatus({ ...base, codes: [{ value: 'INHS 1' }] })).toEqual({
      text: 'INHS 1',
      tone: 'normal',
      aboutCodes: true,
    })
    expect(captureStatus({ ...base, codes: [{ value: 'A' }, { value: 'B' }] }).text).toBe('2 codes')
  })

  it('puts the photo limit first', () => {
    const status = captureStatus({ ...base, codes: [{ value: 'A' }], limitReached: true })
    expect(status).toEqual({ text: 'Photo limit reached (10)', tone: 'warning', aboutCodes: false })
  })

  it('says which record photos go to until the first photo', () => {
    const adding = { ...base, adding: true, targetIdentifier: 'INHS 1' }
    expect(captureStatus(adding).text).toBe('Adding to INHS 1')
    expect(captureStatus({ ...adding, targetIdentifier: '' }).text).toBe('Adding to this record')
    expect(captureStatus({ ...adding, photoCount: 1 }).text).toBe('')
  })
})
