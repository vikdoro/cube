import { IDENTITY, SLOTS, SOLVED } from 'flatcube'
import { placements } from 'flatcube/board'
import { describe, expect, it } from 'vitest'
import { frameAt, TOTAL_MS } from './unfold'

describe('the cube opening into the board', () => {
  it('ends on the board exactly, so the real board takes over without a jump', () => {
    const { shapes, plates } = frameAt(SOLVED, IDENTITY, TOTAL_MS)
    const board = placements(IDENTITY)
    for (const { index } of SLOTS) {
      const s = shapes.find(x => x.key === 's' + index)!
      s.points.forEach((p, i) => { expect(p[0]).toBeCloseTo(board[index].points[i][0]); expect(p[1]).toBeCloseTo(board[index].points[i][1]) })
    }
    expect(plates).toBe(1)
    expect(shapes.filter(s => s.key.startsWith('body')).every(s => s.opacity === 0)).toBe(true)
  })

  it('never folds a sticker flat on the way', () => {
    const area = (ps: readonly (readonly number[])[]) =>
      Math.abs(ps.reduce((a, [x, y], i) => { const [x2, y2] = ps[(i + 1) % ps.length]; return a + x * y2 - x2 * y }, 0)) / 2
    // the end of the dive, just before the morph: every sticker is seen from above, none edge on
    const { shapes } = frameAt(SOLVED, IDENTITY, 5600)
    for (const s of shapes.filter(x => x.key.startsWith('s'))) expect(area(s.points), s.key).toBeGreaterThan(20)
  })
})
