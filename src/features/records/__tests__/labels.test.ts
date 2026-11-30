import { displayIdentifier, toSingleLine } from '../utils/labels'

describe('toSingleLine', () => {
  it('joins lines with single spaces', () => {
    expect(toSingleLine('MEXICO: Oaxaca,\n  Sierra Juárez\r\n\n2100 m ')).toBe(
      'MEXICO: Oaxaca, Sierra Juárez 2100 m',
    )
  })
})

describe('displayIdentifier', () => {
  it('shows the identifier when the record has one', () => {
    expect(displayIdentifier({ identifier: 'INHS-12345' })).toBe('INHS-12345')
  })

  it('shows a placeholder when the record has none', () => {
    expect(displayIdentifier({ identifier: '' })).toBe('No identifier')
  })
})
