/*
 * The Roll hint: a plan for solving the 2×2 board, kept in step with each roll. Pure and stateless; every function
 * returns a new object. Spec: docs/milestones/02-tadaroll/02-roll-hints.md.
 *
 * Step 1 gets every white on top in the fewest rolls (of the nearest landings, the one with the least spinning left).
 * Step 2 turns the cubes with the cheapest series of routines that keep white on top: a half spin of one cube (6 rolls)
 * or quarter spins of two cubes in a row or column (5 rolls). Routines carry a `kind`, not words (they live in text.ts).
 *
 * A hint is plain JSON: `steps` the current stage's rolls (take-backs put in after an off-plan roll marked `back`),
 * `pos` how far along, `routines` step 2's whole plan (`null` in step 1), `r` the routine being done and `pieces` the
 * cubes it changes (for the frame; `[]` in step 1).
 */
import { byCell, MOVE_IDS, MOVES, rolled, SOLVED, solved, type Board, type MoveId } from './model'

export type Kind = 'half' | 'quarter'
export type Stage = 'white' | Kind
export interface Routine { kind: Kind; cells: readonly number[]; moves: readonly MoveId[] }
export interface Step { move: MoveId; back: boolean }   // back: a take-back put in after a roll off the plan
export interface Hint {
  steps: readonly Step[]               // the current stage's rolls, take-backs included
  pos: number                          // how far along
  routines: readonly Routine[] | null  // step 2's whole plan; null in step 1
  r: number                            // the routine being done
  pieces: readonly number[]            // the cubes the current routine changes; [] in step 1
}
export interface Spins { cost: number; path: Routine[] }
export interface Progress { stage: number; stages: number; kind: Stage; rolls: MoveId[]; done: number; back: boolean }

export const HALF: readonly MoveId[] = ['r0+', 'c0+', 'r0+', 'c0-', 'r0-', 'c0-']   // the top left cube spins half way round
const PAIRS: readonly (readonly [readonly number[], readonly MoveId[]])[] = [   // two cubes spin a quarter each
  [[1, 3], ['r0+', 'r1+', 'c0+', 'r0-', 'r1-']], [[0, 2], ['r0+', 'r1+', 'c1+', 'r0-', 'r1-']],
  [[2, 3], ['c0+', 'c1+', 'r0+', 'c0-', 'c1-']], [[0, 1], ['c0+', 'c1+', 'r1+', 'c0-', 'c1-']],
]
// each quarter routine comes twice: its moves, then the same moves reversed and turned the other way
// the order is part of the contract: the spin search takes the first of equal costs
export const ROUTINES: readonly Routine[] = [
  // the half spin moved to cell c: its rows shift down by c's row, its columns right by c's column
  ...[0, 1, 2, 3].map((c): Routine => ({
    kind: 'half', cells: [c],
    moves: HALF.map(m => `${m[0]}${(+m[1] + (m[0] === 'r' ? c >> 1 : c % 2)) % 2}${m[2]}` as MoveId),
  })),
  ...PAIRS.flatMap(([cells, moves]) =>
    [moves, [...moves].reverse().map(m => MOVES[m].inv)].map((w): Routine => ({ kind: 'quarter', cells, moves: w }))),
]

// the ways up by cell after a roll: the cube on each cell moves, and rolls unless it stays put
export const rollCells = (cells: readonly string[], id: MoveId): string[] => {
  const mv = MOVES[id], next: string[] = []
  cells.forEach((o, c) => { next[mv.to[c]] = mv.to[c] === c ? o : rolled(o, mv.roll) })
  return next
}
export const allWhite = (cells: readonly string[]): boolean => cells.every(o => o[0] === 'W')

// the cheapest routines (fewest rolls) from a white-up position to solved: the prototype's search, kept exactly so
// the plans match it (the next position is the open one of least cost, the first in line on ties)
export function spins(cells: readonly string[]): Spins | null {
  if (!allWhite(cells)) return null
  type Node = { cells: string[]; cost: number; path: Routine[] }
  const best = new Map<string, Node>([[cells.join(), { cells: [...cells], cost: 0, path: [] }]])
  const open = new Set(best.keys())
  while (open.size) {
    const key = [...open].reduce((a, b) => best.get(a)!.cost <= best.get(b)!.cost ? a : b), at = best.get(key)!
    open.delete(key)
    if (at.cells.every(o => o === SOLVED)) return { cost: at.cost, path: at.path }
    for (const r of ROUTINES) {
      const next = r.moves.reduce(rollCells, at.cells), k = next.join(), cost = at.cost + r.moves.length
      if (!best.has(k) || cost < best.get(k)!.cost) { best.set(k, { cells: next, cost, path: [...at.path, r] }); open.add(k) }
    }
  }
  return null
}

// begin routine r: its rolls, and the cubes now on the cells it changes
function startRoutine(b: Board, routines: readonly Routine[], r: number): Hint {
  const rt = routines[r]
  return { steps: rt.moves.map(move => ({ move, back: false })), pos: 0, routines, r, pieces: rt.cells.map(c => b.at.indexOf(c)) }
}

// the next stage to show: the rolls to white-up, or step 2's routines
export function planRoll(b: Board): Hint | null {
  if (solved(b)) return null
  const start = byCell(b)
  if (allWhite(start)) return startRoutine(b, spins(start)!.path, 0)
  const seen = new Set([start.join()])
  for (let layer = [{ cells: start, moves: [] as MoveId[] }]; layer.length;) {
    const next: typeof layer = []
    for (const n of layer) for (const id of MOVE_IDS) {
      const cells = rollCells(n.cells, id), k = cells.join()
      if (!seen.has(k)) { seen.add(k); next.push({ cells, moves: [...n.moves, id] }) }
    }
    const white = next.filter(n => allWhite(n.cells))
    if (white.length) {   // of the nearest white-up positions, the one that leaves the least spinning (stable on ties)
      const { moves } = white.map(n => ({ ...n, cost: spins(n.cells)!.cost })).sort((a, c) => a.cost - c.cost)[0]
      return { steps: moves.map(move => ({ move, back: false })), pos: 0, routines: null, r: 0, pieces: [] }
    }
    layer = next
  }
  return null
}

// keep the hint in step with a roll just made (by hand, by Next or by stepping back), which turned the board into b
export function follow(h: Hint | null, b: Board, id: MoveId): Hint | null {
  if (!h || solved(b)) return null
  let { steps, pos } = h
  if (id === steps[pos].move) pos++
  else if (pos && id === MOVES[steps[pos - 1].move].inv) pos--
  else if (h.routines) steps = [...steps.slice(0, pos), { move: MOVES[id].inv, back: true }, ...steps.slice(pos)]   // take it back
  else return planRoll(b)
  if (pos === steps.length) return h.routines && h.r + 1 < h.routines.length ? startRoutine(b, h.routines, h.r + 1) : planRoll(b)
  return { ...h, steps, pos }
}

export const nextRoll = (h: Hint | null): MoveId | null => h ? h.steps[h.pos].move : null

// the cells the current routine's cubes are on now
export const framed = (h: Hint, b: Board): number[] => h.pieces.map(p => b.at[p])

// where the hint is in the method: the stage, and the current stage's rolls (a box each, take-backs not counted)
export function progress(h: Hint): Progress {
  const rolls = h.steps.filter(s => !s.back)
  return {
    stage: h.routines ? h.r + 1 : 0,
    stages: h.routines ? h.routines.length + 1 : 2,
    kind: h.routines ? h.routines[h.r].kind : 'white',
    rolls: rolls.map(s => s.move),
    done: h.steps.slice(0, h.pos).filter(s => !s.back).length,
    back: h.steps[h.pos].back,
  }
}
