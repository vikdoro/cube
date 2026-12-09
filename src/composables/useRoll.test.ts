import { afterEach, describe, expect, it, vi } from 'vitest'
import { isReadonly, isRef } from 'vue'
import source from './useRoll.ts?raw'
import { slides } from '../roll/geometry'
import { firstGame, MOVES, newGame, randomRolls, roll, scrambled, solved, type Game } from '../roll/model'
import { readSaved, ROLL_KEY, VERSION } from '../roll/save'
import { createRoll, useRoll } from './useRoll'

/** A localStorage holding the given items, which notes every write. */
function storage(items: Record<string, string> = {}) {
  const writes: [string, string][] = []
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (k in items ? items[k] : null),
    setItem: (k: string, v: string) => { writes.push([k, v]); items[k] = String(v) },
    removeItem: (k: string) => { writes.push([k, '']); delete items[k] },
  })
  return { items, writes }
}
const stored = (game: Game, hints: boolean) => JSON.stringify({ v: VERSION, game, hints })
const plain = (g: Game): Game => ({ at: [...g.at], rot: [...g.rot], hist: [...g.hist], won: g.won })

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

// a seeded generator, so failures can be reproduced
function seeded(seed: number) {
  return () => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed / 2 ** 31 }
}
// solved by the last roll: one roll from home and back
const solvedGame = (): Game => roll(newGame(['c1+']), 'c1-')

describe('loading', () => {
  it('opens on the fixed first scramble with hints off and nothing sliding when nothing is saved', () => {
    const { writes } = storage()
    const r = createRoll()
    expect(plain(r.game.value)).toEqual(firstGame())
    expect(r.hints.value).toBe(false)
    expect(r.slides.value).toEqual([])
    expect(writes).toEqual([])
  })

  it('carries on from the saved game and Hints setting', () => {
    const game = roll(roll(firstGame(), 'r0+'), 'c1-')
    storage({ [ROLL_KEY]: stored(game, true) })
    const r = createRoll()
    expect(plain(r.game.value)).toEqual(game)
    expect(r.hints.value).toBe(true)
  })

  it('reads storage once, when it is created', () => {
    const { items } = storage()
    const r = createRoll()
    items[ROLL_KEY] = stored(roll(firstGame(), 'r0+'), true)
    expect(plain(r.game.value)).toEqual(firstGame())
  })

  it('hands out read-only state', () => {
    storage()
    const r = createRoll()
    for (const s of [r.game, r.hints, r.slides]) {
      expect(isRef(s)).toBe(true)
      expect(isReadonly(s)).toBe(true)
    }
  })
})

describe('rolling', () => {
  it('makes the roll as the model does and saves the game once, keeping the Hints setting', () => {
    const { items, writes } = storage({ [ROLL_KEY]: stored(firstGame(), true) })
    const r = createRoll()
    const before = r.game.value
    r.roll('r1-')
    expect(plain(r.game.value)).toEqual(roll(firstGame(), 'r1-'))
    expect(r.game.value).not.toBe(before)
    expect(plain(before)).toEqual(firstGame())
    expect(writes.map(([k]) => k)).toEqual([ROLL_KEY])
    expect(readSaved(JSON.parse(items[ROLL_KEY]))).toEqual({ game: roll(firstGame(), 'r1-'), hints: true })
  })

  it('saves after every roll, so a reload carries on from the last one', () => {
    const { writes } = storage()
    const r = createRoll()
    const ids = ['r0+', 'c0+', 'c0-', 'r1-', 'r1-'] as const
    ids.forEach(id => r.roll(id))
    expect(writes).toHaveLength(ids.length)
    const again = createRoll()
    expect(plain(again.game.value)).toEqual(ids.reduce(roll, firstGame()))
    expect(again.game.value.hist).toEqual(ids)
    expect(again.hints.value).toBe(false)
  })

  it('notes the cube the roll pushed over the edge, for the slide', () => {
    storage()
    const r = createRoll()
    const before = r.game.value
    r.roll('c0+')
    expect(r.slides.value).toEqual(slides(before, 'c0+'))
    const next = r.game.value
    r.roll('r1-')
    expect(r.slides.value).toEqual(slides(next, 'r1-'))
  })

  it('keeps working, just unsaved, when storage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('QuotaExceededError') },
      removeItem: () => { throw new Error('SecurityError') },
    })
    const r = createRoll()
    expect(() => r.roll('r0+')).not.toThrow()
    expect(plain(r.game.value)).toEqual(roll(firstGame(), 'r0+'))
  })
})

describe('scrambling (feature 6)', () => {
  it('deals the model\'s full scramble once the board is solved, and saves it once, keeping the Hints setting', () => {
    const { items, writes } = storage({ [ROLL_KEY]: stored(solvedGame(), true) })
    const r = createRoll()
    expect(solved(r.game.value)).toBe(true)
    vi.spyOn(Math, 'random').mockImplementation(seeded(11))
    r.scramble()
    const dealt = scrambled(seeded(11))
    expect(plain(r.game.value)).toEqual(dealt)
    expect(solved(r.game.value)).toBe(false)
    expect(r.game.value.hist).toEqual([])
    expect(r.game.value.won).toBe(false)
    expect(writes.map(([k]) => k)).toEqual([ROLL_KEY])
    expect(readSaved(JSON.parse(items[ROLL_KEY]))).toEqual({ game: dealt, hints: true })
    expect(r.hints.value).toBe(true)
  })

  it('works from a board solved without a roll too (a saved home board)', () => {
    storage({ [ROLL_KEY]: stored(newGame([]), false) })
    const r = createRoll()
    r.scramble()
    expect(solved(r.game.value)).toBe(false)
  })

  it('does nothing while the board is not solved', () => {
    const { writes } = storage()
    const r = createRoll()
    r.roll('r0+')
    const before = r.game.value
    writes.length = 0
    r.scramble()
    expect(r.game.value).toBe(before)
    expect(writes).toEqual([])
  })

  it('slides nothing: the cubes just glide to their new cells', () => {
    storage({ [ROLL_KEY]: stored(roll(newGame(['c1+']), 'c1-'), false) })
    const r = createRoll()
    r.roll('r0+')
    r.roll('r0-')
    expect(r.slides.value).not.toEqual([])
    r.scramble()
    expect(r.slides.value).toEqual([])
  })

  it('starts the count again: rolls after it are counted from the new scramble, and a reload carries on', () => {
    storage({ [ROLL_KEY]: stored(solvedGame(), false) })
    const r = createRoll()
    r.scramble()
    const dealt = plain(r.game.value)
    r.roll('c0+')
    expect(r.game.value.hist).toEqual(['c0+'])
    expect(plain(createRoll().game.value)).toEqual(roll(dealt, 'c0+'))
  })

  it('deals a new board on each solve: solve the dealt board by hand, press again, and another comes', () => {
    storage({ [ROLL_KEY]: stored(solvedGame(), false) })
    const r = createRoll()
    vi.spyOn(Math, 'random').mockImplementation(seeded(3))
    r.scramble()
    const first = plain(r.game.value)
    const undo = [...randomRolls(seeded(3))].reverse().map(id => MOVES[id].inv)
    undo.forEach(id => r.roll(id))
    expect(solved(r.game.value)).toBe(true)
    r.scramble()
    expect(solved(r.game.value)).toBe(false)
    expect(plain(r.game.value)).not.toEqual(first)
    expect(r.game.value.hist).toEqual([])
  })

  it('keeps working, just unsaved, when storage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('QuotaExceededError') },
      removeItem: () => { throw new Error('SecurityError') },
    })
    const r = createRoll()
    // the fresh game is the first scramble: its rolls taken back, last first, solve it
    for (const id of ['r1+', 'c1-', 'r1+', 'c1+', 'r0+', 'r1+', 'r1+', 'c1+', 'r1+', 'c0-', 'r1+', 'r0-'] as const) r.roll(id)
    expect(solved(r.game.value)).toBe(true)
    expect(() => r.scramble()).not.toThrow()
    expect(solved(r.game.value)).toBe(false)
  })
})

describe('the Hints setting (feature 7)', () => {
  it('turns Hints on and saves it once, leaving the game and the slide as they are', () => {
    const game = roll(firstGame(), 'r0+')
    const { items, writes } = storage({ [ROLL_KEY]: stored(game, false) })
    const r = createRoll()
    r.roll('c1-')
    const before = r.game.value, slid = r.slides.value
    writes.length = 0
    r.setHints(true)
    expect(r.hints.value).toBe(true)
    expect(r.game.value).toBe(before)
    expect(r.slides.value).toBe(slid)
    expect(writes.map(([k]) => k)).toEqual([ROLL_KEY])
    expect(readSaved(JSON.parse(items[ROLL_KEY]))).toEqual({ game: roll(game, 'c1-'), hints: true })
  })

  it('turns it off again and saves that', () => {
    const { items } = storage({ [ROLL_KEY]: stored(firstGame(), true) })
    const r = createRoll()
    r.setHints(false)
    expect(r.hints.value).toBe(false)
    expect(readSaved(JSON.parse(items[ROLL_KEY]))).toEqual({ game: firstGame(), hints: false })
  })

  it('does nothing, and writes nothing, when it already is that way', () => {
    const on = storage({ [ROLL_KEY]: stored(firstGame(), true) })
    const r = createRoll()
    r.setHints(true)
    expect(r.hints.value).toBe(true)
    expect(on.writes).toEqual([])
    const off = storage()
    const fresh = createRoll()
    fresh.setHints(false)
    expect(fresh.hints.value).toBe(false)
    expect(off.writes).toEqual([])
  })

  it('survives a reload, and the rolls and scrambles after it keep it', () => {
    storage({ [ROLL_KEY]: stored(roll(newGame(['c1+']), 'c1-'), false) })
    const r = createRoll()
    r.setHints(true)
    expect(createRoll().hints.value).toBe(true)
    r.scramble()
    r.roll('r0+')
    expect(createRoll().hints.value).toBe(true)
  })

  it('keeps working, just unsaved, when storage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('QuotaExceededError') },
      removeItem: () => { throw new Error('SecurityError') },
    })
    const r = createRoll()
    expect(() => r.setHints(true)).not.toThrow()
    expect(r.hints.value).toBe(true)
  })

  it('is the one place Hints changes, ready for the hint (feature 8) and the event (feature 10)', () => {
    expect(source).toMatch(/function setHints\(on: boolean\)/)
    expect(source.match(/hints\.value = /g)).toHaveLength(1)
  })
})

describe('the shared game', () => {
  it('is one game for the whole app, created on first use', () => {
    storage()
    const a = useRoll()
    expect(useRoll()).toBe(a)
    a.roll('r0+')
    expect(useRoll().game.value).toBe(a.game.value)
  })

  it('does not touch storage at import', () => {
    expect(source).not.toMatch(/^(const|let|export const) \w+ = (loadRoll|createRoll)\(/m)
  })
})
