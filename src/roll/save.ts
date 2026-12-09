/*
 * The saved game: the game in progress and the Hints setting, as one JSON string in localStorage under `ROLL_KEY`.
 * The hint is not saved; it is replanned on load. Anything missing, old, broken or impossible loads as a fresh game,
 * and storage that throws leaves the game working, just unsaved. Pure apart from localStorage, which is only touched
 * inside a try. Spec: docs/milestones/02-tadaroll/03-saved-game.md.
 */
import { byCell, firstGame, isMoveId, MOVE_IDS, MOVES, rolled, SOLVED, solved, type Game, type Way } from './model'

export const ROLL_KEY = 'tadaroll'
export const VERSION = 1
export interface Saved { game: Game; hints: boolean }

export const freshSave = (): Saved => ({ game: firstGame(), hints: false })

const WAYS_ROLLED: readonly Way[] = ['E', 'W', 'S', 'N']

// the 24 ways up a cube can be, numbered 0-23, and where each quarter roll takes them (whole numbers, so the search
// over boards is fast: a search over strings is about 190 ms)
const WAY = new Map<string, number>([[SOLVED, 0]])
const NEXT: Record<Way, number[]> = { E: [], W: [], S: [], N: [] }
{
  const names = [SOLVED]
  for (let i = 0; i < names.length; i++) {
    for (const w of WAYS_ROLLED) {
      const r = rolled(names[i], w)
      if (!WAY.has(r)) { WAY.set(r, names.length); names.push(r) }
    }
  }
  names.forEach((o, i) => { for (const w of WAYS_ROLLED) NEXT[w][i] = WAY.get(rolled(o, w))! })
}

const code = (c: readonly number[]): number => c[0] + 24 * c[1] + 576 * c[2] + 13824 * c[3]

// every board by cell that rolls reach from solved (41,472 of 331,776), built on the first call
let reached: Set<number> | undefined
function reachedSet(): Set<number> {
  if (reached) return reached
  const seen = new Set<number>(), start = [0, 0, 0, 0]
  seen.add(code(start))
  for (let layer = [start]; layer.length;) {
    const next: number[][] = []
    for (const c of layer) for (const id of MOVE_IDS) {
      const mv = MOVES[id], n = [0, 0, 0, 0]
      for (let cell = 0; cell < 4; cell++) n[mv.to[cell]] = mv.to[cell] === cell ? c[cell] : NEXT[mv.roll][c[cell]]
      const k = code(n)
      if (!seen.has(k)) { seen.add(k); next.push(n) }
    }
    layer = next
  }
  return (reached = seen)
}

/** Whether rolls can get the ways up by cell (`byCell(board)`) from solved; anything else is false. */
export function reachable(cells: readonly string[]): boolean {
  if (!Array.isArray(cells) || cells.length !== 4) return false
  const c = cells.map(o => WAY.get(o))
  return c.every(n => n !== undefined) && reachedSet().has(code(c as number[]))
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** The saved game and Hints setting in `x`, built from fresh arrays with only the known fields, or null if it won't do. */
export function readSaved(x: unknown): Saved | null {
  if (!isObject(x) || x.v !== VERSION || typeof x.hints !== 'boolean' || !isObject(x.game)) return null
  const { at, rot, hist, won } = x.game
  if (!Array.isArray(at) || at.length !== 4 || ![0, 1, 2, 3].every(i => at.includes(i))) return null
  if (!Array.isArray(rot) || rot.length !== 4 || !rot.every(o => typeof o === 'string' && WAY.has(o))) return null
  if (!Array.isArray(hist) || !hist.every(isMoveId) || typeof won !== 'boolean') return null
  const game: Game = { at: [...at], rot: [...rot], hist: [...hist], won }
  if (won && !solved(game)) return null
  return reachable(byCell(game)) ? { game, hints: x.hints } : null
}

/** The saved game, or a fresh one when there is none or it won't do. Reads storage on each call; never writes. */
export function loadRoll(): Saved {
  try {
    const raw = localStorage.getItem(ROLL_KEY)
    return (raw === null ? null : readSaved(JSON.parse(raw))) ?? freshSave()
  } catch {
    return freshSave()
  }
}

/** Keeps the game and Hints setting; does nothing if storage is missing or full. */
export function saveRoll(s: Saved): void {
  try {
    const { at, rot, hist, won } = s.game
    localStorage.setItem(ROLL_KEY, JSON.stringify({ v: VERSION, game: { at, rot, hist, won }, hints: s.hints }))
  } catch { /* unsaved, but the game works */ }
}
