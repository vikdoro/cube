import { afterEach, describe, expect, it, vi } from 'vitest'
import source from './save.ts?raw'
import { allWhite, planRoll, rollCells } from './hints'
import {
  byCell, FIRST_SCRAMBLE, firstGame, home, MOVE_IDS, newGame, roll, rolled, scrambled, SOLVED, stepBack,
  type Game, type MoveId,
} from './model'
import { freshSave, loadRoll, reachable, readSaved, ROLL_KEY, saveRoll, VERSION, type Saved } from './save'

// a seeded generator, so failures can be reproduced
function seeded(seed: number) {
  return () => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed / 2 ** 31 }
}
const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o) }
  return o
}
// every way up a cube can be (24)
const WAYS = (() => {
  const seen = new Set([SOLVED])
  for (let grew = true; grew;) {
    grew = false
    for (const o of [...seen]) for (const w of ['E', 'W', 'S', 'N'] as const) {
      const r = rolled(o, w)
      if (!seen.has(r)) { seen.add(r); grew = true }
    }
  }
  return [...seen]
})()
// every position by cell that rolls can reach from solved, found by a search in the test itself
const REACHABLE = (() => {
  const start = [SOLVED, SOLVED, SOLVED, SOLVED]
  const seen = new Set([start.join()])
  for (let layer = [start]; layer.length;) {
    const next: string[][] = []
    for (const c of layer) for (const id of MOVE_IDS) {
      const n = rollCells(c, id), k = n.join()
      if (!seen.has(k)) { seen.add(k); next.push(n) }
    }
    layer = next
  }
  return seen
})()
// a game a few rolls into a scramble, with hints on
const played = (): Saved => {
  let game = scrambled(seeded(7))
  for (const id of ['r0+', 'c1-', 'r1+', 'c0+'] as MoveId[]) game = roll(game, id)
  return { game, hints: true }
}
const stored = (s: Saved) => JSON.stringify({ v: VERSION, game: s.game, hints: s.hints })
// the game as plain data, with no fields but the four
const plain = (g: Game): Game => ({ at: [...g.at], rot: [...g.rot], hist: [...g.hist], won: g.won })

/** A localStorage holding the given items, which notes every write. */
function storage(items: Record<string, string> = {}) {
  const writes: [string, string][] = []
  const store = {
    getItem: (k: string) => (k in items ? items[k] : null),
    setItem: (k: string, v: string) => { writes.push([k, v]); items[k] = String(v) },
    removeItem: (k: string) => { writes.push([k, '']); delete items[k] },
  }
  vi.stubGlobal('localStorage', store)
  return { items, writes }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a fresh game', () => {
  it('is the fixed first scramble with hints off', () => {
    const s = freshSave()
    expect(s.hints).toBe(false)
    expect(s.game).toEqual(firstGame())
    expect(s.game).toEqual(newGame(FIRST_SCRAMBLE))
  })

  it('is a new object each time', () => {
    const a = freshSave(), b = freshSave()
    expect(a).not.toBe(b)
    expect(a.game).not.toBe(b.game)
  })
})

describe('which boards can be reached', () => {
  it('answers quickly from a cold start (the first call builds any table it needs)', async () => {
    vi.resetModules()
    const fresh = await import('./save')
    const t = performance.now()
    fresh.reachable(byCell(firstGame()))
    fresh.reachable([rolled(SOLVED, 'E'), SOLVED, SOLVED, SOLVED])
    expect(performance.now() - t).toBeLessThan(100)
  })

  it('takes solved and every board the scrambles reach', () => {
    expect(reachable(byCell(home()))).toBe(true)
    expect(reachable(byCell(firstGame()))).toBe(true)
    const random = seeded(3)
    for (let i = 0; i < 50; i++) expect(reachable(byCell(scrambled(random)))).toBe(true)
  })

  it('agrees with a search on every white-up board (96 of 256 reachable)', () => {
    const white = WAYS.filter(o => o[0] === 'W')
    let yes = 0
    for (const a of white) for (const b of white) for (const c of white) for (const d of white) {
      const cells = [a, b, c, d]
      expect(reachable(cells)).toBe(REACHABLE.has(cells.join()))
      if (REACHABLE.has(cells.join())) yes++
    }
    expect(yes).toBe(96)
  })

  it('agrees with a search on 3000 random boards', () => {
    expect(REACHABLE.size).toBe(41472)
    const random = seeded(11)
    let yes = 0
    for (let i = 0; i < 3000; i++) {
      const cells = [0, 1, 2, 3].map(() => WAYS[Math.floor(random() * WAYS.length)])
      const want = REACHABLE.has(cells.join())
      expect(reachable(cells)).toBe(want)
      if (want) yes++
    }
    expect(yes).toBeGreaterThan(0)
  })

  it('rejects a single cube rolled on its own, and takes one spun half way (the half spin routine)', () => {
    expect(reachable([rolled(SOLVED, 'E'), SOLVED, SOLVED, SOLVED])).toBe(false)
    expect(reachable(['WYGBRO', SOLVED, SOLVED, SOLVED])).toBe(true)
  })
})

describe('reading saved data', () => {
  it('gives back a saved game as it was', () => {
    const s = played()
    expect(readSaved(JSON.parse(stored(s)))).toEqual({ game: plain(s.game), hints: true })
    expect(readSaved(JSON.parse(stored(freshSave())))).toEqual(freshSave())
  })

  it('keeps a won game, a game with no rolls and hints off', () => {
    let game = newGame(['r0+'])
    expect(readSaved({ v: VERSION, game, hints: false })).toEqual({ game, hints: false })
    game = roll(game, 'r0-')
    expect(game.won).toBe(true)
    expect(readSaved({ v: VERSION, game, hints: false })).toEqual({ game, hints: false })
  })

  it('keeps a game stepped back onto the solved board (not won)', () => {
    const game = stepBack(roll(roll(newGame(['r0+']), 'r0-'), 'c0+'))
    expect(game.won).toBe(false)
    expect(readSaved({ v: VERSION, game, hints: true })).toEqual({ game, hints: true })
  })

  it('keeps only the known fields', () => {
    const s = played()
    const x = { v: VERSION, game: { ...s.game, hint: { steps: [] }, moves: 4 }, hints: true, variant: 'roll' }
    const got = readSaved(x)!
    expect(got).toStrictEqual({ game: plain(s.game), hints: true })
    expect(Object.keys(got.game).sort()).toEqual(['at', 'hist', 'rot', 'won'])
  })

  it('does not change or hand back the data it was given', () => {
    const x = deepFreeze(JSON.parse(stored(played())))
    const got = readSaved(x)!
    expect(got.game).not.toBe(x.game)
    expect(got.game.at).not.toBe(x.game.at)
    expect(got.game.rot).not.toBe(x.game.rot)
    expect(got.game.hist).not.toBe(x.game.hist)
  })

  it('turns down anything that does not fit the shape', () => {
    const good = JSON.parse(stored(played()))
    const g = good.game
    const bad: unknown[] = [
      undefined, null, 0, 1, true, 'tadaroll', [], [good],
      {},
      { ...good, v: undefined },
      { ...good, v: 0 },
      { ...good, v: 2 },
      { ...good, v: '1' },
      { ...good, hints: undefined },
      { ...good, hints: 'true' },
      { ...good, hints: 1 },
      { ...good, game: undefined },
      { ...good, game: null },
      { ...good, game: [] },
      { ...good, game: { ...g, at: undefined } },
      { ...good, game: { ...g, at: [0, 1, 2] } },
      { ...good, game: { ...g, at: [0, 1, 2, 3, 4] } },
      { ...good, game: { ...g, at: [0, 1, 1, 3] } },
      { ...good, game: { ...g, at: [0, 1, 2, 4] } },
      { ...good, game: { ...g, at: [0, 1, 2, -1] } },
      { ...good, game: { ...g, at: [0, 1, 2, 2.5] } },
      { ...good, game: { ...g, at: ['0', 1, 2, 3] } },
      { ...good, game: { ...g, at: 'abcd' } },
      { ...good, game: { ...g, rot: undefined } },
      { ...good, game: { ...g, rot: g.rot.slice(0, 3) } },
      { ...good, game: { ...g, rot: [...g.rot, SOLVED] } },
      { ...good, game: { ...g, rot: [SOLVED, SOLVED, SOLVED, 'WYBGO'] } },
      { ...good, game: { ...g, rot: [SOLVED, SOLVED, SOLVED, 'WWBGOR'] } },   // not a way up a cube can be
      { ...good, game: { ...g, rot: [SOLVED, SOLVED, SOLVED, 'wybgor'] } },
      { ...good, game: { ...g, rot: [SOLVED, SOLVED, SOLVED, 7] } },
      { ...good, game: { ...g, rot: [rolled(SOLVED, 'E'), SOLVED, SOLVED, SOLVED] } },   // can't be reached
      { ...good, game: { ...g, hist: undefined } },
      { ...good, game: { ...g, hist: 'r0+' } },
      { ...good, game: { ...g, hist: ['r0+', 'r2+'] } },
      { ...good, game: { ...g, hist: ['r0+', null] } },
      { ...good, game: { ...g, won: undefined } },
      { ...good, game: { ...g, won: 'false' } },
      { ...good, game: { ...g, won: true } },   // won, but not solved
    ]
    for (const x of bad) expect(readSaved(x), JSON.stringify(x)).toBeNull()
  })

  it('turns down the prototype\'s saved shape and the 3×3 app\'s saved progress', () => {
    const g = played().game
    expect(readSaved({ variant: 'roll', hints: true, game: { ...g, hint: null } })).toBeNull()
    expect(readSaved({ level: 3, lilyLevel: 2, seen: { undo: true } })).toBeNull()
  })

  it('every board it takes can be planned', () => {
    const random = seeded(5)
    for (let i = 0; i < 20; i++) {
      const s = readSaved({ v: VERSION, game: scrambled(random), hints: true })!
      expect(planRoll(s.game)).not.toBeNull()
    }
    // a white-up board one can't reach is turned down, so the planner never sees it
    const white = WAYS.filter(o => o[0] === 'W')
    const stuck = white.map(o => [o, SOLVED, SOLVED, SOLVED]).find(c => !REACHABLE.has(c.join()) && allWhite(c))!
    expect(readSaved({ v: VERSION, game: { at: [0, 1, 2, 3], rot: stuck, hist: [], won: false }, hints: true })).toBeNull()
  })
})

describe('saving and loading', () => {
  it('saving then loading gives back the same board, rolls and Hints setting', () => {
    const { items } = storage()
    const s = played()
    saveRoll(s)
    expect(loadRoll()).toEqual({ game: plain(s.game), hints: true })
    expect(JSON.parse(items[ROLL_KEY])).toEqual({ v: VERSION, game: plain(s.game), hints: true })
  })

  it('a reload after rolling and stepping back carries on from there', () => {
    storage()
    let game = firstGame()
    for (const id of ['r0+', 'c0-', 'r1+'] as MoveId[]) game = roll(game, id)
    game = stepBack(game)
    saveRoll({ game, hints: false })
    const back = loadRoll()
    expect(back.game).toEqual(game)
    expect(stepBack(stepBack(back.game))).toEqual(firstGame())
  })

  it('a later save replaces the earlier one', () => {
    storage()
    saveRoll(played())
    saveRoll(freshSave())
    expect(loadRoll()).toEqual(freshSave())
  })

  it('writes only its own key, as one JSON string', () => {
    const { writes } = storage({ practice: '{"level":3}' })
    saveRoll(played())
    expect(writes).toHaveLength(1)
    expect(writes[0][0]).toBe(ROLL_KEY)
    expect(ROLL_KEY).toBe('tadaroll')
    expect(typeof writes[0][1]).toBe('string')
  })

  it('does not change the game it saves', () => {
    storage()
    const s = deepFreeze(played())
    expect(() => saveRoll(s)).not.toThrow()
  })

  it('loading writes nothing', () => {
    const { writes } = storage({ [ROLL_KEY]: stored(played()) })
    loadRoll()
    storage({ [ROLL_KEY]: '{oops' })
    loadRoll()
    expect(writes).toEqual([])
  })

  it('missing data starts a fresh game', () => {
    storage()
    expect(loadRoll()).toEqual(freshSave())
  })

  it('the 3×3 app\'s saved progress starts a fresh game and is left alone', () => {
    const practice = '{"level":4,"crossLevel":2,"seen":{"undo":true}}'
    const { items, writes } = storage({ practice })
    expect(loadRoll()).toEqual(freshSave())
    saveRoll(played())
    expect(items.practice).toBe(practice)
    expect(writes.map(w => w[0])).toEqual([ROLL_KEY])
  })

  it('broken or wrong-shaped data starts a fresh game without throwing', () => {
    const g = played().game
    for (const raw of [
      '', '{oops', 'undefined', 'null', '42', '"tadaroll"', '[]', '{}',
      JSON.stringify({ v: 2, game: g, hints: true }),
      JSON.stringify({ variant: 'roll', hints: true, game: g }),
      JSON.stringify({ v: VERSION, game: { ...g, at: [0, 0, 0, 0] }, hints: true }),
    ]) {
      storage({ [ROLL_KEY]: raw })
      expect(() => loadRoll(), raw).not.toThrow()
      expect(loadRoll(), raw).toEqual(freshSave())
    }
  })

  it('storage that throws leaves the game working, just unsaved', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('QuotaExceededError') },
      removeItem: () => { throw new Error('SecurityError') },
    })
    expect(() => saveRoll(played())).not.toThrow()
    expect(loadRoll()).toEqual(freshSave())
  })

  it('no storage at all, or a getter that throws, leaves the game working', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(() => saveRoll(played())).not.toThrow()
    expect(loadRoll()).toEqual(freshSave())

    const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('SecurityError') } })
    try {
      expect(() => saveRoll(played())).not.toThrow()
      expect(loadRoll()).toEqual(freshSave())
    } finally {
      if (before) Object.defineProperty(globalThis, 'localStorage', before)
      else delete (globalThis as { localStorage?: unknown }).localStorage
    }
  })

  it('reads storage when called, not when the module loads', () => {
    storage({ [ROLL_KEY]: stored(played()) })
    expect(loadRoll().hints).toBe(true)
    storage()
    expect(loadRoll()).toEqual(freshSave())
  })
})

describe('the module', () => {
  it('saves no hint and imports no Vue or engine', () => {
    expect(source).not.toMatch(/from ['"](vue|flatcube)/)
    expect(source).not.toMatch(/document\.|window\./)
    expect(source).not.toMatch(/['"]practice['"]/)
    expect(source).not.toMatch(/planRoll|follow\(/)
  })
})
