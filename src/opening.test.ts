import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { applyMoves, faceOf, IDENTITY, parseMoves, rollTowards, SLOTS, SOLVED, type CubeState, type View } from 'flatcube'
import { placements, type Polygon } from 'flatcube/board'
import { describe, expect, it } from 'vitest'
import * as opening from './opening'
import { frameAt, OPENING, titleAt, typedAt, type Frame, type Title } from './opening'
const CASES: { name: string; state: CubeState; view: View }[] = [
  { name: 'solved, as it starts', state: SOLVED, view: IDENTITY },
  { name: 'scrambled, rolled', state: applyMoves(SOLVED, parseMoves("R U2 F' L D B2 R' U")), view: rollTowards(IDENTITY, [1, 0, 0]) },
]

const stickers = (f: Frame) => f.shapes.filter(s => s.key.startsWith('s'))
const bodies = (f: Frame) => f.shapes.filter(s => s.key.startsWith('body'))
const signedArea = (ps: Polygon) =>
  ps.reduce((a, [x, y], i) => { const [x2, y2] = ps[(i + 1) % ps.length]; return a + x * y2 - x2 * y }, 0) / 2
// every corner turns the same way: no corner folded over and no bow-tie
const convex = (ps: Polygon) => {
  const turns = ps.map((p, i) => {
    const q = ps[(i + 1) % ps.length], r = ps[(i + 2) % ps.length]
    return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])
  })
  return turns.every(t => t > 0) || turns.every(t => t < 0)
}
const samples = (from = 0) => {
  const out: number[] = []
  for (let ms = from; ms < OPENING.ms; ms += 20) out.push(ms)
  return [...out, OPENING.ms]
}

describe('the opening and the title beats', () => {
  // finding 2026-12-07: "Ta" lands together as the last stage (the morph) starts, "da" 400 ms later
  it('runs for 6.4 s, showing "Ta" as the morph starts and "da" 400 ms later', () => {
    expect(OPENING).toEqual({ ms: 6400, beats: [5600, 5600, 6000, 6000] })
  })

  it('puts both beats in the last stage, where the plates fade in, with time to fade in before the end', () => {
    const [ta, , da] = OPENING.beats
    expect(frameAt(SOLVED, IDENTITY, ta).plates).toBe(0)
    expect(frameAt(SOLVED, IDENTITY, ta + 20).plates).toBeGreaterThan(0)
    expect(da - ta).toBe(400)
    expect(da + 200).toBeLessThanOrEqual(OPENING.ms)
  })

  // finding 2026-12-07: every load plays the full opening; the short version and the version choice are gone
  it('has one version only: no short one, no version to pick', () => {
    expect(opening).not.toHaveProperty('OPENINGS')
    expect(frameAt.length).toBe(3)
    expect(typedAt.length).toBe(1)
    expect(titleAt.length).toBe(1)
  })

  it('counts the letters shown at any moment, ending on all four', () => {
    expect([-100, 0, 3300, 5599, 5600, 5999, 6000, 6400, 9000].map(ms => typedAt(ms)))
      .toEqual([0, 0, 0, 0, 2, 2, 4, 4, 4])
  })
})

describe('the opening', () => {
  const end = OPENING.ms

  it.each(CASES)('ends on the board exactly ($name), so the live board takes over without a jump', ({ state, view }) => {
    const frame = frameAt(state, view, end), board = placements(view)
    const solvedFill = new Map(stickers(frameAt(SOLVED, view, end)).map(s => [faceOf(SOLVED[Number(s.key.slice(1))]), s.fill]))
    const shapes = stickers(frame)
    expect(shapes.map(s => s.key).sort()).toEqual(SLOTS.map(s => 's' + s.index).sort())
    for (const s of shapes) {
      const slot = Number(s.key.slice(1))
      expect(s.points).toHaveLength(4)
      s.points.forEach((p, i) => {
        expect(p[0], `${s.key} corner ${i} x`).toBeCloseTo(board[slot].points[i][0])
        expect(p[1], `${s.key} corner ${i} y`).toBeCloseTo(board[slot].points[i][1])
      })
      expect(s.fill, s.key).toBe(solvedFill.get(faceOf(state[slot])))
    }
    expect(new Set(solvedFill.values()).size).toBe(6)
    expect(frame.plates).toBe(1)
    expect(bodies(frame).length).toBeGreaterThan(0)
    expect(bodies(frame).every(b => b.opacity === 0)).toBe(true)
    expect(frameAt(state, view, end + 5000)).toEqual(frame)
  })

  it('treats a time before the start as the start', () => {
    expect(frameAt(SOLVED, IDENTITY, -500)).toEqual(frameAt(SOLVED, IDENTITY, 0))
  })

  it.each(CASES)('never folds a sticker over at any frame ($name)', ({ state, view }) => {
    for (const ms of samples())
      for (const s of stickers(frameAt(state, view, ms))) expect(convex(s.points), `${s.key} at ${ms} ms`).toBe(true)
  })

  it.each(CASES)('shows every sticker face up, none edge on, once the camera is over the open box ($name)', ({ state, view }) => {
    const board = placements(view)
    for (const ms of samples(4000))
      for (const s of stickers(frameAt(state, view, ms))) {
        const area = signedArea(s.points), target = signedArea(board[Number(s.key.slice(1))].points)
        expect(Math.sign(area), `${s.key} at ${ms} ms winds the board's way`).toBe(Math.sign(target))
        expect(Math.abs(area), `${s.key} at ${ms} ms`).toBeGreaterThan(20)
      }
  })
})

describe('the opening module', () => {
  it('is pure: no Vue', () => {
    const imports = [...readFileSync(join(import.meta.dirname, 'opening.ts'), 'utf8')
      .matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(m => m[1])
    expect(imports.filter(spec => spec === 'vue' || spec.startsWith('vue/') || spec === 'flatcube/vue')).toEqual([])
  })
})

const text = (t: Title) => t.letters.map(l => l.char).join('') + t.word

describe('the title as the opening plays', () => {
  it('reads "cube", then shows "Ta" and "da" in front of it on the beats, "cube" never changing', () => {
    const at = (ms: number) => text(titleAt(ms))
    expect([-100, 0, 3300, 5599, 5600, 5999, 6000, 6400, 9000].map(at)).toEqual([
      'cube', 'cube', 'cube', 'cube', 'Tacube', 'Tacube', 'Tadacube', 'Tadacube', 'Tadacube'])
  })

  it('shows only these three titles through the opening, in order', () => {
    const seen: string[] = []
    for (const ms of samples()) {
      const t = text(titleAt(ms))
      if (seen.at(-1) !== t) seen.push(t)
    }
    expect(seen).toEqual(['cube', 'Tacube', 'Tadacube'])
  })

  it('ends on every letter of "Tada", each just its char and a stable key (every letter types in)', () => {
    expect(titleAt(OPENING.ms).letters).toEqual([
      { char: 'T', key: 0 }, { char: 'a', key: 1 }, { char: 'd', key: 2 }, { char: 'a', key: 3 }])
  })

  it('keeps each letter\'s key for the whole opening', () => {
    for (const ms of samples())
      titleAt(ms).letters.forEach((l, i) => {
        expect(l.key, `letter ${i} at ${ms} ms`).toBe(i)
        expect(l.char).toBe('Tada'[i])
      })
  })

  // finding 2026-12-07: lower-case "cube" from the start, no capital C at any point
  it('matches the letter count the timeline gives, with the word "cube" at every frame', () => {
    for (const ms of samples()) {
      const t = titleAt(ms)
      expect(t.letters).toHaveLength(typedAt(ms))
      expect(t.word).toBe('cube')
    }
  })
})
