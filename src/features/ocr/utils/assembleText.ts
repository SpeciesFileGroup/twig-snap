import type { Box, TextLine } from '../types'

/**
 * Turn recognized lines into the label transcription.
 * - Lines whose center falls inside an exclusion zone (e.g. a barcode) are dropped.
 * - Lines grouped in blocks (ML Kit) keep the engine's order; otherwise (Apple Vision) they are
 *   ordered in rows top-to-bottom and left-to-right.
 */
export function assembleText(lines: TextLine[], exclusionZones: Box[] = []): string {
  const kept = lines.filter(
    (line) => line.text.trim() && !exclusionZones.some((z) => containsCenter(z, line.box)),
  )

  const text = kept.some((l) => l.block != null) ? joinBlocks(kept) : joinRows(kept)
  return text.trim()
}

function joinBlocks(lines: TextLine[]): string {
  const blocks = new Map<number, string[]>()
  for (const line of lines) {
    const key = line.block ?? -1
    blocks.set(key, [...(blocks.get(key) ?? []), line.text])
  }
  return [...blocks.values()].map((b) => b.join('\n')).join('\n')
}

function joinRows(lines: TextLine[]): string {
  const rows: { centerY: number; height: number; items: TextLine[] }[] = []
  const byY = [...lines].sort((a, b) => centerY(a.box) - centerY(b.box))
  for (const line of byY) {
    const cy = centerY(line.box)
    const row = rows.find((r) => Math.abs(r.centerY - cy) < Math.min(r.height, line.box.h) / 2)
    if (row) row.items.push(line)
    else rows.push({ centerY: cy, height: line.box.h, items: [line] })
  }
  return rows
    .map((r) =>
      r.items
        .sort((a, b) => a.box.x - b.box.x)
        .map((l) => l.text)
        .join('  '),
    )
    .join('\n')
}

const centerY = (b: Box) => b.y + b.h / 2

function containsCenter(zone: Box, box: Box): boolean {
  const cx = box.x + box.w / 2
  const cy = centerY(box)
  return cx >= zone.x && cx <= zone.x + zone.w && cy >= zone.y && cy <= zone.y + zone.h
}

export function boundingBox(points: { x: number; y: number }[], margin = 0): Box {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const x1 = Math.min(...xs)
  const y1 = Math.min(...ys)
  const w = Math.max(...xs) - x1
  const h = Math.max(...ys) - y1
  return {
    x: x1 - w * margin,
    y: y1 - h * margin,
    w: w * (1 + 2 * margin),
    h: h * (1 + 2 * margin),
  }
}
