import type { TextLine } from '../types'
import { assembleText, boundingBox } from '../utils/assembleText'

const line = (text: string, x: number, y: number, extra: Partial<TextLine> = {}): TextLine => ({
  text,
  box: { x, y, w: 100, h: 20 },
  ...extra,
})

describe('assembleText', () => {
  it('orders lines without blocks top-to-bottom and left-to-right', () => {
    const result = assembleText([line('Juarez', 0, 50), line('2150 m', 200, 52), line('MEXICO', 0, 10)])
    expect(result).toBe('MEXICO\nJuarez  2150 m')
  })

  it('keeps the engine order for block-grouped lines', () => {
    const result = assembleText([
      line('B1', 0, 100, { block: 1 }),
      line('A1', 0, 0, { block: 0 }),
      line('A2', 0, 20, { block: 0 }),
    ])
    expect(result).toBe('B1\nA1\nA2')
  })

  it('drops lines inside exclusion zones (barcodes)', () => {
    const result = assembleText(
      [line('garbage', 10, 10), line('Label', 300, 10)],
      [{ x: 0, y: 0, w: 150, h: 100 }],
    )
    expect(result).toBe('Label')
  })

  it('returns empty text when nothing is left', () => {
    expect(assembleText([line('  ', 0, 0)])).toBe('')
  })
})

describe('boundingBox', () => {
  it('grows the box by the margin on each side', () => {
    const corners = [
      { x: 10, y: 10 },
      { x: 110, y: 10 },
      { x: 110, y: 60 },
      { x: 10, y: 60 },
    ]
    expect(boundingBox(corners, 0.1)).toEqual({ x: 0, y: 5, w: 120, h: 60 })
  })
})
