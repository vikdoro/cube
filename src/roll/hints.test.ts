import { describe, expect, it } from 'vitest'
import source from './hints.ts?raw'
import {
  allWhite, follow, framed, HALF, nextRoll, planRoll, progress, rollCells, ROUTINES, spins, type Hint, type Routine,
} from './hints'
import {
  byCell, FIRST_SCRAMBLE, firstGame, home, MOVE_IDS, MOVES, newGame, roll, scrambled, SOLVED, solved, stepBack,
  turned, type Board, type Game, type MoveId,
} from './model'

// a seeded generator, so failures can be reproduced
function seeded(seed: number) {
  return () => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed / 2 ** 31 }
}
const apply = (b: Board, ids: readonly MoveId[]) => ids.reduce(turned, b)
const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o) }
  return o
}
const key = (b: Board) => byCell(b).join()
const whiteUp = (b: Board) => byCell(b).every(o => o[0] === 'W')
// the four ways up with white on top
const HALF_SPUN = 'WYGBRO', QUARTER_A = 'WYROBG', QUARTER_B = 'WYORGB'
// the prototype's second full scramble: it ends in half spins
const SECOND_SCRAMBLE: MoveId[] = ['r1-', 'r0+', 'r1-', 'r0-', 'c0+', 'r1-', 'r0-', 'c0-', 'c0-', 'r1+', 'r0-', 'c1+']

// every board nearest to b (fewest rolls) with every white on top, found by a plain search over the model
function nearestWhite(b: Board): { dist: number; boards: Board[] } {
  if (whiteUp(b)) return { dist: 0, boards: [b] }
  const seen = new Set([key(b)])
  for (let layer = [b], dist = 1; ; dist++) {
    const next: Board[] = []
    for (const x of layer) for (const id of MOVE_IDS) {
      const y = turned(x, id)
      if (!seen.has(key(y))) { seen.add(key(y)); next.push(y) }
    }
    const white = next.filter(whiteUp)
    if (white.length) return { dist, boards: white }
    layer = next
  }
}

// plays the game as the app will: a roll (by hand or Next) and the hint following it
const play = (g: Game, h: Hint | null, id: MoveId) => {
  const next = roll(g, id)
  return { g: next, h: follow(h, next, id) }
}
// stepping back: the roll that turned the board is the inverse of the last one made
const back = (g: Game, h: Hint | null) => {
  const id = MOVES[g.hist[g.hist.length - 1]].inv
  const next = stepBack(g)
  return { g: next, h: follow(h, next, id) }
}
// presses Next until the hint goes; returns the game and how many rolls it took
function playOut(g: Game, h: Hint | null, limit = 60) {
  let n = 0
  while (h && n < limit) { ({ g, h } = play(g, h, nextRoll(h)!)); n++ }
  return { g, h, n }
}

describe('the routines', () => {
  it('spins the top left cube half way round in six rolls', () => {
    expect(HALF).toEqual(['r0+', 'c0+', 'r0+', 'c0-', 'r0-', 'c0-'])
  })

  it('are the prototype\'s twelve, in its order', () => {
    const r = (kind: Routine['kind'], cells: number[], moves: string) => ({ kind, cells, moves: moves.split(' ') })
    expect(ROUTINES).toEqual([
      r('half', [0], 'r0+ c0+ r0+ c0- r0- c0-'),
      r('half', [1], 'r0+ c1+ r0+ c1- r0- c1-'),
      r('half', [2], 'r1+ c0+ r1+ c0- r1- c0-'),
      r('half', [3], 'r1+ c1+ r1+ c1- r1- c1-'),
      r('quarter', [1, 3], 'r0+ r1+ c0+ r0- r1-'),
      r('quarter', [1, 3], 'r1+ r0+ c0- r1- r0-'),
      r('quarter', [0, 2], 'r0+ r1+ c1+ r0- r1-'),
      r('quarter', [0, 2], 'r1+ r0+ c1- r1- r0-'),
      r('quarter', [2, 3], 'c0+ c1+ r0+ c0- c1-'),
      r('quarter', [2, 3], 'c1+ c0+ r0- c1- c0-'),
      r('quarter', [0, 1], 'c0+ c1+ r1+ c0- c1-'),
      r('quarter', [0, 1], 'c1+ c0+ r1- c1- c0-'),
    ])
  })

  it('keep white on top and turn only the cubes on their cells', () => {
    expect(ROUTINES).toHaveLength(12)
    for (const rt of ROUTINES) {
      const cells = byCell(apply(home(), rt.moves))
      cells.forEach((o, c) => {
        if (!rt.cells.includes(c)) expect(o).toBe(SOLVED)
        else if (rt.kind === 'half') expect(o).toBe(HALF_SPUN)
        else expect([QUARTER_A, QUARTER_B]).toContain(o)
      })
      if (rt.kind === 'quarter') expect(cells[rt.cells[0]]).toBe(cells[rt.cells[1]])   // both a quarter the same way
    }
  })
})

describe('cells', () => {
  it('rolls the ways up by cell as the model rolls the board', () => {
    const random = seeded(7)
    for (let i = 0; i < 20; i++) {
      const b = scrambled(random)
      for (const id of MOVE_IDS) expect(rollCells(byCell(b), id)).toEqual(byCell(turned(b, id)))
    }
  })

  it('tells when every white is on top', () => {
    expect(allWhite([SOLVED, HALF_SPUN, QUARTER_A, QUARTER_B])).toBe(true)
    expect(allWhite([SOLVED, SOLVED, SOLVED, 'YWBGRO'])).toBe(false)
  })
})

describe('spins', () => {
  it('costs nothing from solved', () => {
    expect(spins([SOLVED, SOLVED, SOLVED, SOLVED])).toEqual({ cost: 0, path: [] })
  })

  it('finds each routine on its own, at its own cost', () => {
    expect(ROUTINES).toHaveLength(12)
    for (const rt of ROUTINES) {
      const s = spins(byCell(apply(home(), rt.moves)))!
      expect(s.cost).toBeLessThanOrEqual(rt.moves.length)
      expect(s.cost).toBe(s.path.reduce((n, p) => n + p.moves.length, 0))
    }
  })

  it('is null when a white is not on top', () => {
    expect(spins(byCell(firstGame()))).toBeNull()
  })

  it('solves every white-up board the rolls reach, and its path costs what it says', () => {
    const random = seeded(11)
    for (let i = 0; i < 100; i++) {
      for (const b of nearestWhite(scrambled(random)).boards) {
        const s = spins(byCell(b))
        expect(s).not.toBeNull()
        expect(solved(apply(b, s!.path.flatMap(p => p.moves)))).toBe(true)
        expect(s!.cost).toBe(s!.path.reduce((n, p) => n + p.moves.length, 0))
        expect(s!.cost).toBeLessThanOrEqual(20)
      }
    }
  })
})

describe('planning', () => {
  it('has nothing to plan on a solved board', () => {
    expect(planRoll(home())).toBeNull()
  })

  it('plans the first scramble as the prototype does', () => {
    expect(planRoll(firstGame())).toEqual({
      steps: ['r0+', 'c1-', 'r1+', 'r1+'].map(move => ({ move, back: false })), pos: 0, routines: null, r: 0, pieces: [],
    })
    const white = apply(firstGame(), ['r0+', 'c1-', 'r1+', 'r1+'])
    expect(planRoll(white)).toEqual({
      steps: ['r0+', 'r1+', 'c0+', 'r0-', 'r1-'].map(move => ({ move, back: false })),
      pos: 0,
      routines: [ROUTINES[4], ROUTINES[6]],
      r: 0,
      pieces: [3, 1],
    })
  })

  it('plans the second scramble, which ends in half spins, as the prototype does', () => {
    const g = newGame(SECOND_SCRAMBLE)
    expect(planRoll(g)!.steps.map(s => s.move)).toEqual(['c0+', 'r0+', 'r0+', 'c1+'])
    const white = apply(g, ['c0+', 'r0+', 'r0+', 'c1+'])
    const h = planRoll(white)!
    expect(h.routines).toEqual([ROUTINES[0], ROUTINES[3]])
    expect(h.pieces).toEqual([0])
  })

  it('gets every white on top in the fewest rolls, landing where the least spinning is left', () => {
    const random = seeded(3)
    for (let i = 0; i < 200; i++) {
      const g = scrambled(random), h = planRoll(g)!
      const near = nearestWhite(g)
      if (near.dist === 0) { expect(h.routines).not.toBeNull(); continue }
      expect(h.routines).toBeNull()
      expect(h.pos).toBe(0)
      expect(h.pieces).toEqual([])
      expect(h.steps.every(s => !s.back)).toBe(true)
      expect(h.steps).toHaveLength(near.dist)
      const landing = apply(g, h.steps.map(s => s.move))
      expect(whiteUp(landing)).toBe(true)
      const least = Math.min(...near.boards.map(b => spins(byCell(b))!.cost))
      expect(spins(byCell(landing))!.cost).toBe(least)
    }
  })

  it('plans step 2 from a white-up board: the cheapest routines, the first one ready', () => {
    const white = apply(firstGame(), ['r0+', 'c1-', 'r1+', 'r1+'])
    const h = planRoll(white)!
    expect(h.routines).toEqual(spins(byCell(white))!.path)
    expect(h.r).toBe(0)
    expect(h.steps).toEqual(h.routines![0].moves.map(move => ({ move, back: false })))
    // the cubes now on the routine's cells
    expect(h.pieces).toEqual(h.routines![0].cells.map(c => white.at.indexOf(c)))
  })

  it('is deterministic and plain JSON', () => {
    const h = planRoll(firstGame())
    expect(planRoll(firstGame())).toEqual(h)
    expect(JSON.parse(JSON.stringify(h))).toEqual(h)
  })
})

describe('following the plan', () => {
  it('ends solved from any of 200 scrambles by following the hint\'s rolls', () => {
    const random = seeded(5)
    for (let i = 0; i < 200; i++) {
      const g = scrambled(random)
      const out = playOut(g, planRoll(g))
      expect(solved(out.g)).toBe(true)
      expect(out.h).toBeNull()
      expect(out.n).toBeLessThanOrEqual(25)
    }
  })

  it('moves on with each planned roll, and on to the next routine with its cubes', () => {
    let g = firstGame(), h = planRoll(g)
    for (const id of ['r0+', 'c1-', 'r1+'] as MoveId[]) ({ g, h } = play(g, h, id))
    expect(h!.pos).toBe(3)
    ;({ g, h } = play(g, h, 'r1+'))   // step 1 done: step 2 planned
    expect(h).toEqual(planRoll(g))
    for (const id of ['r0+', 'r1+', 'c0+', 'r0-', 'r1-'] as MoveId[]) ({ g, h } = play(g, h, id))
    expect(h!.r).toBe(1)
    expect(h!.pos).toBe(0)
    expect(h!.routines).toEqual([ROUTINES[4], ROUTINES[6]])
    expect(h!.steps.map(s => s.move)).toEqual(ROUTINES[6].moves)
    expect(h!.pieces).toEqual([2, 0])
    ;({ g, h } = playOut(g, h))
    expect(solved(g)).toBe(true)
  })

  it('adds the roll that takes it back when a roll mid-routine is off the plan', () => {
    let g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+']), h = planRoll(g)
    ;({ g, h } = play(g, h, 'r0+'))
    ;({ g, h } = play(g, h, 'c1+'))   // off the plan: r1+ was next
    expect(h!.pos).toBe(1)
    expect(h!.steps[1]).toEqual({ move: 'c1-', back: true })
    expect(h!.steps.slice(2).map(s => s.move)).toEqual(['r1+', 'c0+', 'r0-', 'r1-'])
    ;({ g, h } = play(g, h, 'r1-'))   // off again: a second take-back goes in front
    expect(h!.steps.slice(1, 3)).toEqual([{ move: 'r1+', back: true }, { move: 'c1-', back: true }])
    ;({ g, h } = play(g, h, 'r1+'))
    ;({ g, h } = play(g, h, 'c1-'))
    expect(h!.pos).toBe(3)
    expect(nextRoll(h)).toBe('r1+')
    ;({ g, h } = playOut(g, h))
    expect(solved(g)).toBe(true)
  })

  it('adds a take-back at the very start of a routine too', () => {
    let g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+']), h = planRoll(g)
    ;({ g, h } = play(g, h, 'c0+'))
    expect(h!.pos).toBe(0)
    expect(h!.steps[0]).toEqual({ move: 'c0-', back: true })
    expect(h!.steps).toHaveLength(6)
  })

  it('moves the plan back when stepping back, in a routine and in step 1', () => {
    let g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+']), h = planRoll(g)
    const start = h
    ;({ g, h } = play(g, h, 'r0+'))
    ;({ g, h } = play(g, h, 'r1+'))
    ;({ g, h } = back(g, h))
    expect(h!.pos).toBe(1)
    ;({ g, h } = back(g, h))
    expect(h).toEqual(start)

    g = firstGame(); h = planRoll(g)
    const first = h
    ;({ g, h } = play(g, h, 'r0+'))
    ;({ g, h } = play(g, h, 'c1-'))
    ;({ g, h } = back(g, h))
    ;({ g, h } = back(g, h))
    expect(h).toEqual(first)
  })

  it('moves the plan back when the last planned roll is rolled back by hand', () => {
    let g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+']), h = planRoll(g)
    const start = h
    ;({ g, h } = play(g, h, 'r0+'))
    ;({ g, h } = play(g, h, 'r0-'))
    expect(h).toEqual(start)
  })

  it('steps back over a take-back roll to the off-plan roll it takes back', () => {
    let g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+']), h = planRoll(g)
    ;({ g, h } = play(g, h, 'c1+'))
    const offPlan = h
    ;({ g, h } = play(g, h, 'c1-'))   // the take-back made
    expect(h!.pos).toBe(1)
    ;({ g, h } = back(g, h))
    expect(h).toEqual(offPlan)
  })

  it('replans when a roll in step 1 is off the plan', () => {
    let g = firstGame(), h = planRoll(g)
    ;({ g, h } = play(g, h, 'r0+'))
    ;({ g, h } = play(g, h, 'r1-'))   // c1- was next
    expect(h).toEqual(planRoll(g))
  })

  it('goes when the board is solved, and stays gone without a hint', () => {
    const g = newGame(['r0+'])
    expect(follow(planRoll(g), roll(g, 'r0-'), 'r0-')).toBeNull()
    expect(follow(null, roll(firstGame(), 'r0+'), 'r0+')).toBeNull()
  })

  it('keeps in step with hand rolls, Next and stepping back mixed, and still ends solved', () => {
    const random = seeded(9)
    for (let i = 0; i < 50; i++) {
      let g = scrambled(random), h = planRoll(g)
      for (let k = 0; k < 30 && h; k++) {
        const pick = random()
        if (pick < 0.5) ({ g, h } = play(g, h, nextRoll(h)!))
        else if (pick < 0.8) ({ g, h } = play(g, h, MOVE_IDS[Math.floor(random() * 8)]))
        else if (g.hist.length) ({ g, h } = back(g, h))
        expect(h === null).toBe(solved(g))   // the hint goes exactly when the board is solved
      }
      if (!h) continue
      const out = playOut(g, h, 200)
      expect(solved(out.g)).toBe(true)
    }
  })

  it('never changes the hint it is given', () => {
    const g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+'])
    const h = deepFreeze(planRoll(g))
    const copy = JSON.parse(JSON.stringify(h))
    for (const id of MOVE_IDS) follow(h, roll(g, id), id)
    expect(h).toEqual(copy)
  })
})

describe('what the board shows', () => {
  it('gives the next roll, or none', () => {
    expect(nextRoll(planRoll(firstGame()))).toBe('r0+')
    expect(nextRoll(null)).toBeNull()
  })

  it('frames the cells the current routine\'s cubes are on, and nothing in step 1', () => {
    expect(framed(planRoll(firstGame())!, firstGame())).toEqual([])
    let g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+']), h = planRoll(g)
    expect(framed(h!, g).sort()).toEqual([1, 3])
    ;({ g, h } = play(g, h, 'r0+'))   // the top right cube moved to the top left
    expect(framed(h!, g).sort()).toEqual([0, 3])
  })

  it('gives the progress: stage dots, the stage, a box per roll', () => {
    expect(progress(planRoll(firstGame())!)).toEqual({
      stage: 0, stages: 2, kind: 'white', rolls: ['r0+', 'c1-', 'r1+', 'r1+'], done: 0, back: false,
    })
    let g = newGame([...FIRST_SCRAMBLE, 'r0+', 'c1-', 'r1+', 'r1+']), h = planRoll(g)
    ;({ g, h } = play(g, h, 'r0+'))
    ;({ g, h } = play(g, h, 'c1+'))
    expect(progress(h!)).toEqual({
      stage: 1, stages: 3, kind: 'quarter', rolls: ['r0+', 'r1+', 'c0+', 'r0-', 'r1-'], done: 1, back: true,
    })
    ;({ g, h } = play(g, h, 'c1-'))
    expect(progress(h!)).toMatchObject({ done: 1, back: false })
  })
})

describe('the module', () => {
  it('is pure: no Vue, no engine, no storage or page', () => {
    expect(source).not.toMatch(/from ['"](vue|flatcube)/)
    expect(source).not.toMatch(/localStorage|document\.|window\./)
  })
})
