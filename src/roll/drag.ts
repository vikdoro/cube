/*
 * A drag on the Roll board as plain data: which row or column it took, and the rolls to make as the finger moves.
 * Pure, so the component only wires pointer events. Spec: docs/milestones/02-tadaroll/04-roll-board-on-screen.md.
 */
import { SIZE, type Board, type MoveId } from './model'
import { PITCH } from './geometry'

export type Line = 'r0' | 'r1' | 'c0' | 'c1'
/** `x`, `y`: where the finger went down; `line`: set once it has moved `DEAD_ZONE`; `done`: places rolled so far. */
export interface Drag { piece: number; x: number; y: number; line: Line | null; done: number }

/** px the finger must go before it picks a line, so a tap or a wobble rolls nothing. */
export const DEAD_ZONE = 10

export const startDrag = (piece: number, x: number, y: number): Drag => ({ piece, x, y, line: null, done: 0 })

/** The drag with the finger at (x, y) on a board `width` px wide, and the rolls that takes: one each time the finger
 *  has gone a cube further, to the nearest place, and back if it comes back. The given drag isn't changed. */
export function dragTo(d: Drag, b: Board, x: number, y: number, width: number): { drag: Drag; rolls: MoveId[] } {
  const dx = x - d.x, dy = y - d.y
  let line = d.line
  if (!line) {
    if (Math.hypot(dx, dy) < DEAD_ZONE) return { drag: d, rolls: [] }
    const cell = b.at[d.piece]
    line = (Math.abs(dx) > Math.abs(dy) ? `r${Math.floor(cell / SIZE)}` : `c${cell % SIZE}`) as Line
  }
  if (width <= 0) return { drag: { ...d, line }, rolls: [] }
  const along = line[0] === 'r' ? dx : dy
  const want = Math.round(along / (width * PITCH / 100)) + 0   // + 0: never -0
  const way = want > d.done ? 1 : -1
  const rolls: MoveId[] = []
  for (let n = d.done; n !== want; n += way) rolls.push(`${line}${way > 0 ? '+' : '-'}` as MoveId)
  return { drag: { ...d, line, done: want }, rolls }
}
