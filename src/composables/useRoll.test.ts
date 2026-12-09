import { afterEach, describe, expect, it, vi } from 'vitest'
import { isReadonly, isRef } from 'vue'
import source from './useRoll.ts?raw'
import { slides } from '../roll/geometry'
import { firstGame, roll, type Game } from '../roll/model'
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

afterEach(() => { vi.unstubAllGlobals() })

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
