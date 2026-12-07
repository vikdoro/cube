import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { applyMoves, faceOf, IDENTITY, parseMoves, rollTowards, SLOTS, SOLVED, type CubeState, type View } from 'flatcube'
import { placements, type Polygon } from 'flatcube/board'
import { describe, expect, it } from 'vitest'
import { frameAt, OPENINGS, titleAt, typedAt, type Frame, type OpeningVersion, type Title } from './opening'

const VERSIONS: OpeningVersion[] = ['full', 'short']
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
const samples = (version: OpeningVersion, from = 0) => {
  const out: number[] = []
  for (let ms = from; ms < OPENINGS[version].ms; ms += 20) out.push(ms)
  return [...out, OPENINGS[version].ms]
}

describe('the opening versions and the title beats', () => {
  it('runs the full version for 6.4 s, typing "Ta" as the lid opens and "da" just before the end', () => {
    expect(OPENINGS.full).toEqual({ ms: 6400, typed: 0, beats: [3300, 3520, 5900, 6120] })
  })

  it('runs the short version for 1.5 s, starting on "Ta" and typing only "da" before the board lands', () => {
    expect(OPENINGS.short).toEqual({ ms: 1500, typed: 2, beats: [1000, 1220] })
  })

  it('counts the letters shown at any moment, ending on all four', () => {
    const full = (ms: number) => typedAt('full', ms), short = (ms: number) => typedAt('short', ms)
    expect([-100, 0, 3299, 3300, 3519, 3520, 5899, 5900, 6119, 6120, 6400, 9000].map(full))
      .toEqual([0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4])
    expect([-100, 0, 999, 1000, 1219, 1220, 1500, 9000].map(short)).toEqual([2, 2, 2, 3, 3, 4, 4, 4])
  })
})

describe.each(VERSIONS)('the %s opening', version => {
  const end = OPENINGS[version].ms

  it.each(CASES)('ends on the board exactly ($name), so the live board takes over without a jump', ({ state, view }) => {
    const frame = frameAt(state, view, end, version), board = placements(view)
    const solvedFill = new Map(stickers(frameAt(SOLVED, view, end, version)).map(s => [faceOf(SOLVED[Number(s.key.slice(1))]), s.fill]))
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
    expect(frameAt(state, view, end + 5000, version)).toEqual(frame)
  })

  it('treats a time before the start as the start', () => {
    expect(frameAt(SOLVED, IDENTITY, -500, version)).toEqual(frameAt(SOLVED, IDENTITY, 0, version))
  })

  it.each(CASES)('never folds a sticker over at any frame ($name)', ({ state, view }) => {
    for (const ms of samples(version))
      for (const s of stickers(frameAt(state, view, ms, version))) expect(convex(s.points), `${s.key} at ${ms} ms`).toBe(true)
  })

  it.each(CASES)('shows every sticker face up, none edge on, once the camera is over the open box ($name)', ({ state, view }) => {
    const board = placements(view)
    for (const ms of samples(version, version === 'full' ? 4000 : 0))
      for (const s of stickers(frameAt(state, view, ms, version))) {
        const area = signedArea(s.points), target = signedArea(board[Number(s.key.slice(1))].points)
        expect(Math.sign(area), `${s.key} at ${ms} ms winds the board's way`).toBe(Math.sign(target))
        expect(Math.abs(area), `${s.key} at ${ms} ms`).toBeGreaterThan(20)
      }
  })
})

describe('the short opening', () => {
  it('starts with the solid cube still there and no plates', () => {
    const frame = frameAt(SOLVED, IDENTITY, 0, 'short')
    expect(frame.plates).toBe(0)
    expect(bodies(frame).every(b => b.opacity === 1)).toBe(true)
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
  it('reads "Cube", then types "Tada" in front of it on the full version\'s beats, the C dropping as the T lands', () => {
    const at = (ms: number) => text(titleAt('full', ms))
    expect([-100, 0, 3299, 3300, 3519, 3520, 5899, 5900, 6119, 6120, 6400, 9000].map(at)).toEqual([
      'Cube', 'Cube', 'Cube', 'Tcube', 'Tcube', 'Tacube', 'Tacube', 'Tadcube', 'Tadcube', 'Tadacube', 'Tadacube', 'Tadacube'])
  })

  it('shows only these five titles through the full version, in order', () => {
    const seen: string[] = []
    for (const ms of samples('full')) {
      const t = text(titleAt('full', ms))
      if (seen.at(-1) !== t) seen.push(t)
    }
    expect(seen).toEqual(['Cube', 'Tcube', 'Tacube', 'Tadcube', 'Tadacube'])
  })

  it('types every letter in during the full version', () => {
    const { letters } = titleAt('full', OPENINGS.full.ms)
    expect(letters).toEqual([
      { char: 'T', key: 0, types: true }, { char: 'a', key: 1, types: true },
      { char: 'd', key: 2, types: true }, { char: 'a', key: 3, types: true }])
  })

  it('starts the short version on "Tacube" at once, typing in only "da"', () => {
    const at = (ms: number) => text(titleAt('short', ms))
    expect([-100, 0, 999, 1000, 1219, 1220, 1500, 9000].map(at))
      .toEqual(['Tacube', 'Tacube', 'Tacube', 'Tadcube', 'Tadcube', 'Tadacube', 'Tadacube', 'Tadacube'])
    expect(titleAt('short', 0).letters.map(l => l.types)).toEqual([false, false])
    expect(titleAt('short', OPENINGS.short.ms).letters).toEqual([
      { char: 'T', key: 0, types: false }, { char: 'a', key: 1, types: false },
      { char: 'd', key: 2, types: true }, { char: 'a', key: 3, types: true }])
  })

  it.each(VERSIONS)('keeps each letter\'s key and whether it types in for the whole %s version', version => {
    for (const ms of samples(version))
      titleAt(version, ms).letters.forEach((l, i) => {
        expect(l.key, `letter ${i} at ${ms} ms`).toBe(i)
        expect(l.char).toBe('Tada'[i])
        expect(l.types).toBe(i >= OPENINGS[version].typed)
      })
  })

  it.each(VERSIONS)('matches the letter count the %s timeline gives, with "Cube" only before any letter', version => {
    for (const ms of samples(version)) {
      const t = titleAt(version, ms)
      expect(t.letters).toHaveLength(typedAt(version, ms))
      expect(t.word).toBe(t.letters.length ? 'cube' : 'Cube')
    }
  })
})
