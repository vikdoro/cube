import { describe, expect, it } from 'vitest'
import source from './model.ts?raw'
import {
  byCell, FIRST_SCRAMBLE, firstGame, FULL, home, isMoveId, MOVE_IDS, MOVES, newGame, randomRolls, roll, rolled,
  scrambled, SIZE, SOLVED, solved, stepBack, turned, type Board, type Game, type MoveId,
} from './model'

// a seeded generator, so failures can be reproduced
function seeded(seed: number) {
  return () => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed / 2 ** 31 }
}
const apply = (b: Board, ids: readonly MoveId[]) => ids.reduce(turned, b)
const plain = (b: Board): Board => ({ at: [...b.at], rot: [...b.rot] })
// every way up a cube can be (24), reached by rolling the solved cube
const waysUp = () => {
  const seen = new Set([SOLVED])
  for (let grew = true; grew;) {
    grew = false
    for (const o of [...seen]) for (const w of ['E', 'W', 'S', 'N'] as const) {
      const r = rolled(o, w)
      if (!seen.has(r)) { seen.add(r); grew = true }
    }
  }
  return [...seen]
}
const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o) }
  return o
}

describe('the board', () => {
  it('is 2×2, with the eight rolls in a fixed order', () => {
    expect(SIZE).toBe(2)
    expect(MOVE_IDS).toEqual(['r0+', 'r0-', 'c0+', 'c0-', 'r1+', 'r1-', 'c1+', 'c1-'])
    expect(Object.keys(MOVES).sort()).toEqual([...MOVE_IDS].sort())
  })

  it('starts solved: every cube on its own cell, white up', () => {
    expect(SOLVED).toBe('WYBGOR')
    expect(home()).toEqual({ at: [0, 1, 2, 3], rot: [SOLVED, SOLVED, SOLVED, SOLVED] })
    expect(solved(home())).toBe(true)
  })

  it('moves the cubes of a line as the prototype does, and leaves the other line alone', () => {
    expect(MOVES['r0+']).toEqual({ to: [1, 0, 2, 3], roll: 'E', inv: 'r0-', wrap: { 1: [1, 0] } })
    expect(MOVES['r0-']).toEqual({ to: [1, 0, 2, 3], roll: 'W', inv: 'r0+', wrap: { 0: [-1, 0] } })
    expect(MOVES['c0+']).toEqual({ to: [2, 1, 0, 3], roll: 'S', inv: 'c0-', wrap: { 2: [0, 1] } })
    expect(MOVES['c0-']).toEqual({ to: [2, 1, 0, 3], roll: 'N', inv: 'c0+', wrap: { 0: [0, -1] } })
    expect(MOVES['r1+']).toEqual({ to: [0, 1, 3, 2], roll: 'E', inv: 'r1-', wrap: { 3: [1, 0] } })
    expect(MOVES['r1-']).toEqual({ to: [0, 1, 3, 2], roll: 'W', inv: 'r1+', wrap: { 2: [-1, 0] } })
    expect(MOVES['c1+']).toEqual({ to: [0, 3, 2, 1], roll: 'S', inv: 'c1-', wrap: { 3: [0, 1] } })
    expect(MOVES['c1-']).toEqual({ to: [0, 3, 2, 1], roll: 'N', inv: 'c1+', wrap: { 1: [0, -1] } })
  })

  it('rolls a cube a quarter turn: top, bottom, far, near, left, right', () => {
    expect(rolled(SOLVED, 'E')).toBe('ORBGYW')   // rolled right: the left side comes up
    expect(rolled(SOLVED, 'W')).toBe('ROBGWY')
    expect(rolled(SOLVED, 'S')).toBe('BGYWOR')   // rolled towards you: the far side comes up
    expect(rolled(SOLVED, 'N')).toBe('GBWYOR')
    expect(waysUp()).toHaveLength(24)
  })

  it('rolls only the cubes in the line', () => {
    const b = turned(home(), 'r0+')
    expect(b.at).toEqual([1, 0, 2, 3])
    expect(b.rot).toEqual([rolled(SOLVED, 'E'), rolled(SOLVED, 'E'), SOLVED, SOLVED])
  })

  it('gives back the same board after each roll and its opposite, and after four of one roll', () => {
    const start = firstGame()
    for (const id of MOVE_IDS) {
      expect(plain(apply(start, [id, MOVES[id].inv]))).toEqual(plain(start))
      expect(plain(apply(start, [id, id, id, id]))).toEqual(plain(start))
      expect(plain(apply(home(), [id, MOVES[id].inv]))).toEqual(home())
    }
  })

  it('does not change the board it is given', () => {
    const b = deepFreeze(plain(home()))
    expect(() => turned(b, 'c1-')).not.toThrow()
    expect(b).toEqual(home())
  })

  it('lists the way up of the cube on each cell', () => {
    const b = turned(home(), 'c0+')
    expect(byCell(b)).toEqual([rolled(SOLVED, 'S'), SOLVED, rolled(SOLVED, 'S'), SOLVED])
    const f = firstGame()
    f.at.forEach((cell, p) => expect(byCell(f)[cell]).toBe(f.rot[p]))
  })

  it('is solved only when every cube is solved, wherever it sits', () => {
    expect(solved({ at: [3, 2, 1, 0], rot: [SOLVED, SOLVED, SOLVED, SOLVED] })).toBe(true)
    expect(solved({ at: [0, 1, 2, 3], rot: [SOLVED, SOLVED, SOLVED, rolled(rolled(SOLVED, 'E'), 'E')] })).toBe(false)
    expect(solved({ at: [0, 1, 2, 3], rot: [SOLVED, SOLVED, SOLVED, 'WYGBRO'] })).toBe(false)   // white up, spun half way
  })

  it('knows a roll id when it sees one', () => {
    for (const id of MOVE_IDS) expect(isMoveId(id)).toBe(true)
    for (const x of ['r2+', 'r0', 'c1*', '', null, 3, {}]) expect(isMoveId(x)).toBe(false)
  })
})

describe('a game', () => {
  it('is a board with no rolls yet and not won', () => {
    const g = newGame(['r0+', 'c1-'])
    expect(g).toEqual({ ...apply(home(), ['r0+', 'c1-']), hist: [], won: false })
  })

  it('opens on the prototype’s fixed first scramble', () => {
    expect(FIRST_SCRAMBLE).toEqual(['r0+', 'r1-', 'c0+', 'r1-', 'c1-', 'r1-', 'r1-', 'r0-', 'c1-', 'r1-', 'c1+', 'r1-'])
    expect(firstGame()).toEqual({
      at: [2, 0, 1, 3], rot: ['YWORBG', 'GBWYOR', 'BGORWY', 'ORYWGB'], hist: [], won: false,
    })
    expect(firstGame()).not.toBe(firstGame())
  })

  it('stays JSON as it is, so it can be saved', () => {
    let g = roll(firstGame(), 'r0+')
    g = roll(g, 'c1-')
    expect(JSON.parse(JSON.stringify(g))).toEqual(g)
  })
})

describe('scrambling', () => {
  it('makes 40 random rolls, none undoing the one before', () => {
    const random = seeded(1)
    expect(FULL).toBe(40)
    for (let i = 0; i < 200; i++) {
      const ids = randomRolls(random)
      expect(ids).toHaveLength(FULL)
      ids.forEach(id => expect(MOVE_IDS).toContain(id))
      ids.slice(1).forEach((id, j) => expect(id).not.toBe(MOVES[ids[j]].inv))
    }
  })

  it('picks the roll at floor(random × 8) in MOVE_IDS, skipping one that undoes the last', () => {
    const values = [0, 0.13, 0.25, 0.99]   // r0+, r0- (undoes it: skipped), c0+, c1-
    let i = 0
    const random = () => i < values.length ? values[i++] : 0.5   // then r1+ for ever
    expect(randomRolls(random).slice(0, 4)).toEqual(['r0+', 'c0+', 'c1-', 'r1+'])
  })

  it('never deals a solved board, and deals a fresh game', () => {
    const random = seeded(2)
    for (let i = 0; i < 200; i++) {
      const g = scrambled(random)
      expect(solved(g)).toBe(false)
      expect(g.hist).toEqual([])
      expect(g.won).toBe(false)
    }
  })

  it('tries again when the rolls happen to end solved', () => {
    let calls = 0
    const next = seeded(3)
    const random = () => calls++ < FULL ? 0 : next()   // the first try is 40 × r0+, which ends solved
    const g = scrambled(random)
    expect(calls).toBeGreaterThan(FULL)
    expect(solved(g)).toBe(false)
  })

  it('deals the board its rolls make', () => {
    const a = seeded(4), b = seeded(4)
    const ids = randomRolls(a)
    expect(scrambled(b)).toEqual(newGame(ids))
  })
})

describe('rolling and stepping back', () => {
  it('records each roll, and marks the game won by the roll that solves it', () => {
    let g = newGame(['c0+'])
    g = roll(g, 'r1+')
    expect(g.hist).toEqual(['r1+'])
    expect(g.won).toBe(false)
    g = roll(g, 'r1-')
    g = roll(g, 'c0-')
    expect(g.hist).toEqual(['r1+', 'r1-', 'c0-'])
    expect(solved(g)).toBe(true)
    expect(g.won).toBe(true)
  })

  it('starts a new count when play goes on after a solve', () => {
    let g = roll(newGame(['c0+']), 'c0-')
    expect(g.won).toBe(true)
    g = roll(g, 'r0+')
    expect(g.hist).toEqual(['r0+'])
    expect(g.won).toBe(false)
  })

  it('steps back through every roll since the scramble to the scramble itself', () => {
    const random = seeded(5)
    for (let t = 0; t < 20; t++) {
      const start = scrambled(random)
      let g = start
      for (const id of randomRolls(random).slice(0, 25)) if (!g.won) g = roll(g, id)
      if (g.won) continue
      while (g.hist.length) g = stepBack(g)
      expect(g).toEqual(start)
    }
  })

  it('steps back one roll at a time, and not won', () => {
    let g = roll(newGame(['c0+']), 'r0+')
    g = roll(g, 'r0-')
    g = roll(g, 'c0-')
    expect(g.won).toBe(true)
    g = stepBack(g)
    expect(g.won).toBe(false)
    expect(g.hist).toEqual(['r0+', 'r0-'])
    expect(plain(g)).toEqual(plain(newGame(['c0+'])))
  })

  it('does nothing when stepping back past the scramble', () => {
    const g = firstGame()
    expect(stepBack(g)).toBe(g)
  })

  it('does not change the game it is given', () => {
    const g = deepFreeze(roll(firstGame(), 'c1+'))
    const copy = JSON.parse(JSON.stringify(g)) as Game
    roll(g, 'r0-')
    stepBack(g)
    expect(g).toEqual(copy)
  })
})

describe('the module', () => {
  it('is pure: no Vue, no engine, no storage or DOM', () => {
    expect(source).not.toMatch(/from ['"](vue|flatcube)/)
    expect(source).not.toMatch(/localStorage|document\.|window\./)
  })
})
