/*
 * The Roll model: a 2×2 board of cubes seen from above, each with its four sides folded out. Rolling a row or column
 * rolls each cube in it a quarter turn, and the one pushed off one side comes back on the other. Pure and stateless;
 * every function returns a new object. Spec: docs/milestones/02-tadaroll/01-roll-model.md.
 *
 * Cells are numbered 0 top left, 1 top right, 2 bottom left, 3 bottom right. The four cubes ("pieces") are numbered
 * 0-3: `at[p]` is the cell cube p is on, `rot[p]` its way up, a string of colours in the order top, bottom, far, near,
 * left, right. Solved is `SOLVED`; the cubes look alike, so `at` doesn't matter. Roll ids are `r<row>±` (+ right) and
 * `c<column>±` (+ down).
 */

export type Colour = 'W' | 'Y' | 'B' | 'G' | 'O' | 'R'
export type Way = 'E' | 'W' | 'S' | 'N'
export type MoveId = 'r0+' | 'r0-' | 'c0+' | 'c0-' | 'r1+' | 'r1-' | 'c1+' | 'c1-'
export interface Move {
  to: readonly number[]   // the cell the cube on each cell moves to
  roll: Way
  inv: MoveId
  wrap: Readonly<Partial<Record<number, readonly [number, number]>>>   // which way the cube on a cell leaves the edge
}
export interface Board { at: readonly number[]; rot: readonly string[] }
// plain JSON, so it can be saved as is
export interface Game extends Board { hist: readonly MoveId[]; won: boolean }

export const SIZE = 2
export const SOLVED = 'WYBGOR'
export const FULL = 40

// new top, bottom, far, near, left, right: taken from these indices of the old way up
const ROLL: Record<Way, readonly number[]> = { E: [4, 5, 2, 3, 1, 0], W: [5, 4, 2, 3, 0, 1], S: [2, 3, 1, 0, 4, 5], N: [3, 2, 0, 1, 4, 5] }
export const rolled = (o: string, way: Way): string => ROLL[way].map(i => o[i]).join('')

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i)

// the order is part of the contract: the scramble's random pick indexes into it
export const MOVE_IDS: readonly MoveId[] = ['r0+', 'r0-', 'c0+', 'c0-', 'r1+', 'r1-', 'c1+', 'c1-']

// built as the prototype's makeRoll/addTurn, so it reads like the reference
export const MOVES = (() => {
  const moves = {} as Record<MoveId, Move>
  const cells = SIZE * SIZE
  // a roll and its opposite; `cycle` maps a cell to where its cube goes
  const addTurn = (id: string, cycle: number[][], wrap: Move['wrap'], wrapBack: Move['wrap'], rolls: [Way, Way]) => {
    const to = range(cells), back = range(cells)
    for (const [a, b] of cycle) { to[a] = b; back[b] = a }
    moves[`${id}+` as MoveId] = { to, roll: rolls[0], inv: `${id}-` as MoveId, wrap }
    moves[`${id}-` as MoveId] = { to: back, roll: rolls[1], inv: `${id}+` as MoveId, wrap: wrapBack }
  }
  const n = SIZE
  for (let i = 0; i < n; i++) {
    addTurn(`r${i}`, range(n).map(k => [i * n + k, i * n + (k + 1) % n]), { [i * n + n - 1]: [1, 0] }, { [i * n]: [-1, 0] }, ['E', 'W'])
    addTurn(`c${i}`, range(n).map(k => [k * n + i, ((k + 1) % n) * n + i]), { [(n - 1) * n + i]: [0, 1] }, { [i]: [0, -1] }, ['S', 'N'])
  }
  return moves as Readonly<Record<MoveId, Move>>
})()

// the prototype's first full scramble: it needs both kinds of spin
export const FIRST_SCRAMBLE: readonly MoveId[] = ['r0+', 'r1-', 'c0+', 'r1-', 'c1-', 'r1-', 'r1-', 'r0-', 'c1-', 'r1-', 'c1+', 'r1-']

export const home = (): Board => ({ at: range(SIZE * SIZE), rot: range(SIZE * SIZE).map(() => SOLVED) })

export const turned = (b: Board, id: MoveId): Board => {
  const mv = MOVES[id]
  return {
    at: b.at.map(c => mv.to[c]),
    rot: b.rot.map((r, p) => mv.to[b.at[p]] === b.at[p] ? r : rolled(r, mv.roll)),
  }
}

export const solved = (b: Board): boolean => b.rot.every(r => r === SOLVED)

export const byCell = (b: Board): string[] => b.at.reduce<string[]>((a, cell, p) => { a[cell] = b.rot[p]; return a }, [])

export const isMoveId = (x: unknown): x is MoveId => typeof x === 'string' && (MOVE_IDS as readonly string[]).includes(x)

export const newGame = (seq: readonly MoveId[]): Game =>
  ({ ...seq.reduce(turned, home()), hist: [], won: false })

export const firstGame = (): Game => newGame(FIRST_SCRAMBLE)

// random rolls that never undo the one before; a skipped pick still uses up a random() call
export function randomRolls(random: () => number = Math.random): MoveId[] {
  const seq: MoveId[] = []
  while (seq.length < FULL) {
    const id = MOVE_IDS[Math.floor(random() * MOVE_IDS.length)]
    if (MOVES[id].inv !== seq[seq.length - 1]) seq.push(id)
  }
  return seq
}

// a scramble that happens to land solved is dealt again
export function scrambled(random: () => number = Math.random): Game {
  for (;;) {
    const g = newGame(randomRolls(random))
    if (!solved(g)) return g
  }
}

export const roll = (g: Game, id: MoveId): Game => {
  const b = turned(g, id)
  // playing on after a solve starts a new count, so stepping back can't go back past the solve
  return { ...b, hist: [...(g.won ? [] : g.hist), id], won: solved(b) }
}

export const stepBack = (g: Game): Game => {
  if (!g.hist.length) return g
  return { ...turned(g, MOVES[g.hist[g.hist.length - 1]].inv), hist: g.hist.slice(0, -1), won: false }
}
