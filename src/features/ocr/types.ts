export type Box = { x: number; y: number; w: number; h: number }

export type TextLine = {
  text: string
  box: Box
  block?: number
}
