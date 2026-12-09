/*
 * Where the Roll board draws things, in % of the board's width: the cells, a cube's size, the colour of each side and
 * the slide of a cube pushed off one edge and back on the other. Pure, so the parts that can go wrong are tested
 * without a DOM. Spec: docs/milestones/02-tadaroll/04-roll-board-on-screen.md.
 */
import { MOVES, SIZE, type Board, type Colour, type MoveId } from './model'

export interface Point { x: number; y: number }
/** A cube a roll pushed over the edge: a copy (`ghost`, the way up before the roll) slides out from `from` to `to`,
 *  while the cube itself jumps to `enter`, beyond the far edge, and slides in to its new cell. */
export interface Slide { piece: number; way: string; from: Point; to: Point; enter: Point }
export type Side = 'u' | 'f' | 'n' | 'l' | 'r'

export const PITCH = 49
export const CUBE_WIDTH = 47.3
export const SIDES: readonly Side[] = ['u', 'f', 'n', 'l', 'r']
export const COLOUR_NAME: Readonly<Record<Colour, string>> = { W: 'white', Y: 'yellow', B: 'blue', G: 'green', O: 'orange', R: 'red' }

// where each of SIDES sits in a way up (top, bottom, far, near, left, right): the bottom is never seen
const WAY_INDEX = [0, 2, 3, 4, 5]

/** The middle of a cell, 1% in from the board's edge so the cubes never touch it. */
export const centre = (cell: number): Point => ({ x: 1 + (cell % SIZE + 0.5) * PITCH, y: 1 + (Math.floor(cell / SIZE) + 0.5) * PITCH })

/** The stylesheet colour of each visible side of a cube with this way up. */
export const sideColours = (way: string): Record<Side, string> => {
  const out = {} as Record<Side, string>
  SIDES.forEach((s, i) => { out[s] = `var(--${COLOUR_NAME[way[WAY_INDEX[i]] as Colour]})` })
  return out
}

/** The cubes the roll pushes over the edge (one on 2×2), found on the board as it is before the roll. */
export const slides = (before: Board, id: MoveId): Slide[] => {
  const mv = MOVES[id]
  return before.at.flatMap((cell, piece) => {
    const out = mv.wrap[cell]
    if (!out) return []
    const from = centre(cell), end = centre(mv.to[cell])
    return [{
      piece, way: before.rot[piece], from,
      to: { x: from.x + out[0] * PITCH, y: from.y + out[1] * PITCH },
      enter: { x: end.x - out[0] * PITCH, y: end.y - out[1] * PITCH },
    }]
  })
}

/** The arrow on the row or column a roll moves (feature 8): an SVG path in % of the board, a line across the middle
 *  40% of the line's length and a head at the end it rolls towards. */
export const arrowPath = (id: MoveId): string => {
  const row = id[0] === 'r', fwd = id[2] === '+', i = +id[1]
  const mid = row ? centre(i * SIZE).y : centre(i).x, a = fwd ? 30 : 70, b = fwd ? 70 : 30, tip = fwd ? -6 : 6
  const pt = (u: number, v: number) => row ? `${u} ${v}` : `${v} ${u}`
  return `M${pt(a, mid)}L${pt(b, mid)}M${pt(b + tip, mid - 5)}L${pt(b, mid)}L${pt(b + tip, mid + 5)}`
}

/** The frame round a cell (feature 8): a square the cube's size over it, with corners 12% of that size round. Rounded
 *  to 3 places, so the markup doesn't carry float dust like 1.8500000000000014. */
export const frameBox = (cell: number): { x: number; y: number; size: number; r: number } => {
  const { x, y } = centre(cell), round = (n: number) => Math.round(n * 1000) / 1000
  return { x: round(x - CUBE_WIDTH / 2), y: round(y - CUBE_WIDTH / 2), size: CUBE_WIDTH, r: round(CUBE_WIDTH * 0.12) }
}

/** The keyboard's outline round a cell (feature 9): the frame's box grown 0.6 each side. With its 0.8 stroke it reaches
 *  1.0 outside the cube, exactly where the next cube's hint frame starts, so the two never overlap, and it stays on the board. */
export const selBox = (cell: number): { x: number; y: number; size: number; r: number } => {
  const f = frameBox(cell), round = (n: number) => Math.round(n * 1000) / 1000
  return { x: round(f.x - 0.6), y: round(f.y - 0.6), size: round(f.size + 1.2), r: round(f.r + 0.6) }
}
