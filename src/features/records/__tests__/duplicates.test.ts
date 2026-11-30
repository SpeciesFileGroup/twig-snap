import { checkDuplicate } from '../utils/duplicates'

const code = (identifier: string) => ({ identifier, format: 'QRCode' })

describe('checkDuplicate', () => {
  it('accepts a new code', () => {
    expect(checkDuplicate(code('A1'), [], false)).toBe('new')
  })

  it('rejects registered codes unless duplicates are allowed', () => {
    const existing = [code('A1')]
    expect(checkDuplicate(code('A1'), existing, false)).toBe('duplicate')
    expect(checkDuplicate(code('A1'), existing, true)).toBe('new')
  })

  it('tells codes apart by format', () => {
    expect(checkDuplicate(code('A1'), [{ identifier: 'A1', format: 'Code128' }], false)).toBe('new')
  })

  it('always accepts label-only records', () => {
    expect(checkDuplicate(code(''), [code('')], false)).toBe('new')
  })
})
