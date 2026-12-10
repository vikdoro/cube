import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isReadonly, isRef } from 'vue'
import source from './useRoll.ts?raw'
import { slides } from '../roll/geometry'
import { follow, nextRoll, planRoll, progress, type Hint } from '../roll/hints'
import { firstGame, MOVE_IDS, MOVES, newGame, randomRolls, roll, scrambled, solved, stepBack, type Game, type MoveId } from '../roll/model'
import { readSaved, ROLL_KEY, VERSION } from '../roll/save'
import { createRoll, useRoll } from './useRoll'
import { visit } from '../analytics'

// Hints are off for now (`HINTS_ENABLED` in src/flags.ts, 2026-12-10); these tests run with it on, as the hint code
// stays in place to be turned back on, and "hints off for now" at the end turns it off.
const flags = vi.hoisted(() => ({ HINTS_ENABLED: true }))
vi.mock('../flags', () => flags)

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

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); flags.HINTS_ENABLED = true })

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

describe('the hint (feature 8)', () => {
  /** A plain copy of the hint handed out, to compare with the planner's. */
  const plainHint = (h: Hint | null): Hint | null => h && JSON.parse(JSON.stringify(h))
  // the first scramble with its step 1 rolls made: every white on top, so the plan is step 2's routines
  const whiteUp = (): Game => planRoll(firstGame())!.steps.reduce((g, s) => roll(g, s.move), firstGame())
  // one roll from solved (not solved)
  const nearlySolved = (): Game => newGame(['c1+'])

  describe('planned', () => {
    it('on load when Hints is on and the board is not solved: the planner\'s hint for the saved board', () => {
      const game = roll(roll(firstGame(), 'r0+'), 'c1-')
      storage({ [ROLL_KEY]: stored(game, true) })
      expect(plainHint(createRoll().hint.value)).toEqual(planRoll(game))
      expect(createRoll().hint.value).not.toBeNull()
    })

    it('not on load with Hints off, or with the board solved', () => {
      storage({ [ROLL_KEY]: stored(firstGame(), false) })
      expect(createRoll().hint.value).toBeNull()
      storage({ [ROLL_KEY]: stored(solvedGame(), true) })
      expect(createRoll().hint.value).toBeNull()
      storage({ [ROLL_KEY]: stored(newGame([]), true) })
      expect(createRoll().hint.value).toBeNull()
      storage()
      expect(createRoll().hint.value).toBeNull()
    })

    it('is handed out read-only', () => {
      storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      expect(isRef(r.hint)).toBe(true)
      expect(isReadonly(r.hint)).toBe(true)
    })

    it('is never saved: the save holds the game and the setting only, and a reload plans again', () => {
      const { items } = storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      r.next()
      r.roll('r0+')
      expect(Object.keys(JSON.parse(items[ROLL_KEY])).sort()).toEqual(['game', 'hints', 'v'])
      expect(JSON.stringify(JSON.parse(items[ROLL_KEY]).game)).not.toMatch(/steps|routines|pieces/)
      const again = createRoll()
      expect(plainHint(again.hint.value)).toEqual(planRoll(again.game.value))
    })

    it('when Hints is turned on, for the board as it is; turning it off drops it', () => {
      storage()
      const r = createRoll()
      r.roll('r0+')
      expect(r.hint.value).toBeNull()
      r.setHints(true)
      expect(plainHint(r.hint.value)).toEqual(planRoll(r.game.value))
      r.setHints(false)
      expect(r.hint.value).toBeNull()
      r.roll('c1-')
      expect(r.hint.value).toBeNull()
    })

    it('not when Hints is turned on with the board solved', () => {
      storage({ [ROLL_KEY]: stored(solvedGame(), false) })
      const r = createRoll()
      r.setHints(true)
      expect(r.hint.value).toBeNull()
    })

    it('with a new scramble while Hints is on, and not while it is off', () => {
      storage({ [ROLL_KEY]: stored(solvedGame(), true) })
      const r = createRoll()
      vi.spyOn(Math, 'random').mockImplementation(seeded(5))
      r.scramble()
      expect(plainHint(r.hint.value)).toEqual(planRoll(scrambled(seeded(5))))
      storage({ [ROLL_KEY]: stored(solvedGame(), false) })
      const off = createRoll()
      off.scramble()
      expect(off.hint.value).toBeNull()
    })
  })

  describe('Next', () => {
    it('makes the hinted roll, as a hand roll would: the board, the slide, the save and the hint move on', () => {
      const { items, writes } = storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      const before = r.game.value, h = plainHint(r.hint.value)!, id = nextRoll(h)!
      r.next()
      expect(plain(r.game.value)).toEqual(roll(firstGame(), id))
      expect(r.slides.value).toEqual(slides(before, id))
      expect(writes.map(([k]) => k)).toEqual([ROLL_KEY])
      expect(readSaved(JSON.parse(items[ROLL_KEY]))).toEqual({ game: roll(firstGame(), id), hints: true })
      expect(plainHint(r.hint.value)).toEqual(follow(h, r.game.value, id))
    })

    it('does nothing, and writes nothing, without a hint (Hints off, or solved)', () => {
      const off = storage()
      const r = createRoll()
      r.next()
      expect(plain(r.game.value)).toEqual(firstGame())
      expect(off.writes).toEqual([])
      const done = storage({ [ROLL_KEY]: stored(solvedGame(), true) })
      const s = createRoll()
      const before = s.game.value
      s.next()
      expect(s.game.value).toBe(before)
      expect(done.writes).toEqual([])
    })

    it('pressed until the hint goes always ends solved: the first scramble and 20 random ones', () => {
      const boards = [firstGame(), ...Array.from({ length: 20 }, (_, i) => scrambled(seeded(100 + i)))]
      for (const [i, board] of boards.entries()) {
        storage({ [ROLL_KEY]: stored(board, true) })
        const r = createRoll()
        let presses = 0
        while (r.hint.value && presses < 300) { r.next(); presses++ }
        expect(r.hint.value, `board ${i}`).toBeNull()
        expect(solved(r.game.value), `board ${i}`).toBe(true)
        expect(r.game.value.won, `board ${i}`).toBe(true)
        expect(r.game.value.hist, `board ${i}`).toHaveLength(presses)
      }
    })
  })

  describe('kept in step with the rolls', () => {
    it('a hand roll on the plan moves the progress on, exactly as Next would', () => {
      storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      const h = plainHint(r.hint.value)!, id = nextRoll(h)!
      r.roll(id)
      expect(plainHint(r.hint.value)).toEqual(follow(h, r.game.value, id))
      expect(r.hint.value!.pos).toBe(h.pos + 1)
    })

    it('a roll off the plan mid-routine shows the roll that takes it back', () => {
      storage({ [ROLL_KEY]: stored(whiteUp(), true) })
      const r = createRoll()
      expect(r.hint.value?.routines, 'step 2: routines planned').not.toBeNull()
      r.next()
      const h = plainHint(r.hint.value)!
      const off = MOVE_IDS.find(id => id !== nextRoll(h) && id !== MOVES[h.steps[h.pos - 1].move].inv)!
      r.roll(off)
      expect(nextRoll(r.hint.value)).toBe(MOVES[off].inv)
      expect(r.hint.value!.steps[r.hint.value!.pos].back).toBe(true)
      expect(r.hint.value!.pos).toBe(h.pos)
      expect(progress(r.hint.value!)).toEqual(progress(h))
      r.next()   // the take-back: back where it was
      expect(plainHint(r.hint.value)?.steps.filter(s => !s.back)).toEqual(h.steps.filter(s => !s.back))
      expect(nextRoll(r.hint.value)).toBe(nextRoll(h))
    })

    it('follows every roll the planner\'s way, and is there exactly while the board is not solved', () => {
      storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      const random = seeded(42)
      for (let i = 0; i < 60; i++) {
        const h = plainHint(r.hint.value)
        // mostly the hinted roll, sometimes a random one
        const id: MoveId = h && random() < 0.7 ? nextRoll(h)! : MOVE_IDS[Math.floor(random() * MOVE_IDS.length)]
        r.roll(id)
        const want = h ? follow(h, r.game.value, id) : planRoll(r.game.value)
        expect(plainHint(r.hint.value), `roll ${i}`).toEqual(want)
        expect(r.hint.value === null, `roll ${i}`).toBe(solved(r.game.value))
      }
    })

    it('goes on the roll that solves the board', () => {
      storage({ [ROLL_KEY]: stored(nearlySolved(), true) })
      const r = createRoll()
      expect(nextRoll(r.hint.value)).toBe('c1-')
      r.roll('c1-')
      expect(solved(r.game.value)).toBe(true)
      expect(r.hint.value).toBeNull()
    })

    it('comes back, planned, when a roll is made on the solved board with Hints on', () => {
      storage({ [ROLL_KEY]: stored(solvedGame(), true) })
      const r = createRoll()
      r.roll('r0+')
      expect(plainHint(r.hint.value)).toEqual(planRoll(r.game.value))
      expect(nextRoll(r.hint.value)).toBe('r0-')
    })
  })

  describe('stepping back', () => {
    it('takes back the last roll: the board, the slide and the save, and the plan steps back with it', () => {
      const { items, writes } = storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      const h = plainHint(r.hint.value)!
      r.next()
      const after = r.game.value
      writes.length = 0
      r.stepBack()
      const back = MOVES[after.hist[after.hist.length - 1]].inv
      expect(plain(r.game.value)).toEqual(stepBack(plain(after)))
      expect(plain(r.game.value)).toEqual(firstGame())
      expect(r.slides.value).toEqual(slides(after, back))
      expect(writes.map(([k]) => k)).toEqual([ROLL_KEY])
      expect(readSaved(JSON.parse(items[ROLL_KEY]))).toEqual({ game: firstGame(), hints: true })
      expect(plainHint(r.hint.value)).toEqual(h)
    })

    it('keeps the plan in step mid-routine too, and takes an off-plan roll back off the plan', () => {
      storage({ [ROLL_KEY]: stored(whiteUp(), true) })
      const r = createRoll()
      r.next()
      r.next()
      const h = plainHint(r.hint.value)!
      const off = MOVE_IDS.find(id => id !== nextRoll(h) && id !== MOVES[h.steps[h.pos - 1].move].inv)!
      r.roll(off)
      r.stepBack()
      expect(nextRoll(r.hint.value)).toBe(nextRoll(h))
      expect(progress(r.hint.value!)).toEqual(progress(h))
    })

    it('from the solved board brings the hint back, planned, while Hints is on', () => {
      storage({ [ROLL_KEY]: stored(solvedGame(), true) })
      const r = createRoll()
      expect(r.hint.value).toBeNull()
      r.stepBack()
      expect(solved(r.game.value)).toBe(false)
      expect(plainHint(r.hint.value)).toEqual(planRoll(r.game.value))
    })

    it('does nothing, and writes nothing, with no roll since the scramble', () => {
      const { writes } = storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      const before = r.game.value, h = r.hint.value
      r.stepBack()
      expect(r.game.value).toBe(before)
      expect(r.hint.value).toBe(h)
      expect(writes).toEqual([])
    })

    it('leaves the hint off with Hints off', () => {
      storage()
      const r = createRoll()
      r.roll('r0+')
      r.stepBack()
      expect(plain(r.game.value)).toEqual(firstGame())
      expect(r.hint.value).toBeNull()
    })
  })
})

describe('analytics (feature 10)', () => {
  const umami = { track: vi.fn() }
  const named = (name: string) => umami.track.mock.calls.filter(([n]) => n === name).map(([n, data]) => [n, data])
  beforeEach(() => { umami.track.mockReset(); vi.stubGlobal('umami', umami) })
  // the decided buckets, spelled out here so the test doesn't lean on the code it checks
  const bucket = (n: number) => (n <= 20 ? '1-20' : n <= 50 ? '21-50' : n <= 100 ? '51-100' : '101+')
  // the first scramble's 12 rolls taken back, last first: solves it
  const SOLVE_FIRST: readonly MoveId[] = ['r1+', 'c1-', 'r1+', 'c1+', 'r0+', 'r1+', 'r1+', 'c1+', 'r1+', 'c0-', 'r1+', 'r0-']
  const solveFirst = (r: ReturnType<typeof createRoll>) => SOLVE_FIRST.forEach(id => r.roll(id))

  describe('solved', () => {
    it('is sent once, on the solving roll, with the rolls since the scramble as a bucket and Hints off', () => {
      storage()
      const r = createRoll()
      SOLVE_FIRST.slice(0, -1).forEach(id => r.roll(id))
      expect(named('solved')).toEqual([])
      r.roll(SOLVE_FIRST.at(-1)!)
      expect(solved(r.game.value)).toBe(true)
      expect(named('solved')).toEqual([['solved', { rolls: '1-20', hints: false }]])
    })

    it('counts the rolls since the scramble: 30 rolls are 21-50', () => {
      storage()
      const r = createRoll()
      for (let i = 0; i < 9; i++) { r.roll('r0+'); r.roll('r0-') }
      solveFirst(r)
      expect(r.game.value.hist).toHaveLength(30)
      expect(named('solved')).toEqual([['solved', { rolls: '21-50', hints: false }]])
    })

    it('counts the net rolls: rolls taken back, and the step backs, don\'t count', () => {
      storage()
      const r = createRoll()
      for (let i = 0; i < 20; i++) r.roll('r0+')
      for (let i = 0; i < 20; i++) r.stepBack()
      solveFirst(r)
      expect(named('solved')).toEqual([['solved', { rolls: '1-20', hints: false }]])
    })

    it('counts Next\'s rolls and says Hints was on when the hint solved it', () => {
      storage({ [ROLL_KEY]: stored(firstGame(), true) })
      const r = createRoll()
      let presses = 0
      while (r.hint.value && presses < 500) { r.next(); presses++ }
      expect(solved(r.game.value)).toBe(true)
      expect(named('solved')).toEqual([['solved', { rolls: bucket(presses), hints: true }]])
    })

    it('says whether Hints is on at the solving roll', () => {
      storage()
      const r = createRoll()
      SOLVE_FIRST.slice(0, -1).forEach(id => r.roll(id))
      r.setHints(true)
      r.roll(SOLVE_FIRST.at(-1)!)
      expect(named('solved')).toEqual([['solved', { rolls: '1-20', hints: true }]])
    })

    it('is sent once per scramble: rolling off the solved board and back on sends nothing more, a scramble re-arms it', () => {
      storage()
      const r = createRoll()
      solveFirst(r)
      r.roll('r0+')
      r.roll('r0-')
      expect(solved(r.game.value)).toBe(true)
      expect(named('solved')).toHaveLength(1)
      vi.spyOn(Math, 'random').mockImplementation(seeded(3))
      r.scramble()
      const undo = [...randomRolls(seeded(3))].reverse().map(id => MOVES[id].inv)
      undo.forEach(id => r.roll(id))
      expect(solved(r.game.value)).toBe(true)
      expect(named('solved')).toEqual([
        ['solved', { rolls: '1-20', hints: false }],
        ['solved', { rolls: bucket(undo.length), hints: false }],
      ])
    })

    it('is not sent again after a reload of a solved board, nor by stepping back onto one', () => {
      for (const board of [solvedGame(), newGame([])]) {
        storage({ [ROLL_KEY]: stored(board, false) })
        const r = createRoll()
        r.roll('r0+')
        r.stepBack()
        expect(solved(r.game.value)).toBe(true)
        r.roll('c1+')
        r.roll('c1-')
        expect(solved(r.game.value)).toBe(true)
      }
      expect(named('solved')).toEqual([])
    })
  })

  describe('scramble', () => {
    it('is sent, with no data, when a new board is dealt', () => {
      storage({ [ROLL_KEY]: stored(solvedGame(), false) })
      createRoll().scramble()
      expect(named('scramble')).toEqual([['scramble', undefined]])
    })

    it('is not sent while the board is not solved', () => {
      storage()
      createRoll().scramble()
      expect(umami.track).not.toHaveBeenCalled()
    })
  })

  describe('hints', () => {
    it('is sent with the new setting on each change, and not when it already is that way', () => {
      storage()
      const r = createRoll()
      r.setHints(false)
      r.setHints(true)
      r.setHints(true)
      r.setHints(false)
      expect(named('hints')).toEqual([['hints', { on: true }], ['hints', { on: false }]])
    })
  })

  describe('visit turns', () => {
    it('counts each roll, by hand or by Next, but not step backs, scrambles or loading', () => {
      const turn = vi.spyOn(visit, 'turn')
      storage({ [ROLL_KEY]: stored(solvedGame(), true) })
      const r = createRoll()
      r.scramble()
      expect(turn).not.toHaveBeenCalled()
      r.roll('r0+')
      r.roll('c1-')
      r.next()
      expect(turn).toHaveBeenCalledTimes(3)
      r.stepBack()
      r.stepBack()
      expect(turn).toHaveBeenCalledTimes(3)
    })
  })

  it('sends nothing else: no event for a plain roll, a step back or a Next that doesn\'t solve', () => {
    storage({ [ROLL_KEY]: stored(firstGame(), true) })
    const r = createRoll()
    r.roll('r0+')
    r.stepBack()
    r.next()
    expect(umami.track).not.toHaveBeenCalled()
  })

  it('keeps the game working with Umami missing or throwing', () => {
    for (const u of [undefined, { track: () => { throw new Error('blocked') } }]) {
      storage()
      vi.stubGlobal('umami', u)
      const r = createRoll()
      expect(() => { solveFirst(r); r.scramble(); r.setHints(true) }).not.toThrow()
      expect(solved(r.game.value)).toBe(false)
      expect(r.hints.value).toBe(true)
    }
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

/*
 * Hints are off for now (2026-12-10): one flag, `HINTS_ENABLED` in src/flags.ts, false. A saved Hints on loads off,
 * nothing turns it on, and the planner is never asked. Spec: docs/milestones/03-menu-and-plainer-hints/02-menu-button-and-menu.md.
 */
describe('hints off for now (2026-12-10)', () => {
  beforeEach(() => { flags.HINTS_ENABLED = false })

  it('reads the one flag from src/flags.ts', () => {
    expect(source).toMatch(/import \{ HINTS_ENABLED \} from '\.\.\/flags'/)
  })

  it('loads a saved Hints on as off, with no hint', () => {
    const game = roll(roll(firstGame(), 'r0+'), 'c1-')
    storage({ [ROLL_KEY]: stored(game, true) })
    const r = createRoll()
    expect(plain(r.game.value)).toEqual(game)
    expect(r.hints.value).toBe(false)
    expect(r.hint.value).toBeNull()
  })

  it('keeps Hints off: setHints does nothing, writes nothing and sends no event', () => {
    const umami = { track: vi.fn() }
    vi.stubGlobal('umami', umami)
    const { writes } = storage()
    const r = createRoll()
    r.setHints(true)
    expect(r.hints.value).toBe(false)
    expect(r.hint.value).toBeNull()
    expect(writes).toEqual([])
    expect(umami.track).not.toHaveBeenCalled()
  })

  it('makes no hint on a roll, a scramble or Next, and saves Hints off', () => {
    const { items } = storage({ [ROLL_KEY]: stored(firstGame(), true) })
    const r = createRoll()
    r.roll('r0+')
    expect(r.hint.value).toBeNull()
    expect(readSaved(JSON.parse(items[ROLL_KEY]))).toEqual({ game: roll(firstGame(), 'r0+'), hints: false })
    const before = r.game.value
    r.next()
    expect(r.game.value).toBe(before)
  })
})
