import { equals, FACES, quarterTurn, SLOTS, type CubeState, type Face, type Move, type Vec3 } from 'flatcube'

/**
 * Building another colour first. The method's steps are written for white first (white is D on the cube, yellow U). For
 * another colour, its face is the base: the cube is looked at turned so that face is where white would be, the steps
 * are checked and the hint found there, and the hint's turn is turned back. Face turns never move the centres, so each
 * colour's face is fixed and so is the turn that puts it at the bottom.
 */

/** The colour on each face of the cube. */
export const COLOUR: Record<Face, string> = { U: 'yellow', D: 'white', F: 'green', B: 'blue', L: 'orange', R: 'red' }

export const OPPOSITE: Record<Face, Face> = { U: 'D', D: 'U', F: 'B', B: 'F', L: 'R', R: 'L' }

type Turn = (v: Vec3) => Vec3

// the direction each face looks, as the engine has it (it doesn't export them)
const FACE_NORMAL: Record<Face, Vec3> = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] }

const AXES: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
const DOWN = FACE_NORMAL.D

// for each base, a whole-cube turn that takes its face to the bottom: none for white, else one or two quarter turns
const TURNS = Object.fromEntries(FACES.map(base => {
  const candidates: Turn[] = [v => v, ...AXES.flatMap(a => [
    (v: Vec3) => quarterTurn(v, a),
    (v: Vec3) => quarterTurn(quarterTurn(v, a), a),
    (v: Vec3) => quarterTurn(quarterTurn(quarterTurn(v, a), a), a),
  ])]
  return [base, candidates.find(t => equals(t(FACE_NORMAL[base]), DOWN))!]
})) as Record<Face, Turn>

const slotAt = new Map(SLOTS.map(s => [`${s.pos}|${s.normal}`, s.index]))

// for each base, where each slot goes when the cube is turned
const SLOT_MAP = Object.fromEntries(FACES.map(base => {
  const t = TURNS[base]
  return [base, SLOTS.map(s => slotAt.get(`${t(s.pos)}|${t(s.normal)}`)!)]
})) as Record<Face, number[]>

// for each base, which face each face becomes when the cube is turned, and back
const FACE_MAP = Object.fromEntries(FACES.map(base => [base,
  Object.fromEntries(FACES.map(f => [f, FACES.find(g => equals(FACE_NORMAL[g], TURNS[base](FACE_NORMAL[f])))!]))])) as Record<Face, Record<Face, Face>>
const FACE_BACK = Object.fromEntries(FACES.map(base => [base,
  Object.fromEntries(FACES.map(f => [FACE_MAP[base][f], f]))])) as Record<Face, Record<Face, Face>>

/**
 * The cube as seen with `base` at the bottom: every sticker moves with the turn and is renamed to the place it is
 * at home after the turn, so the solved cube still reads as solved.
 */
export function seenFrom(state: CubeState, base: Face): CubeState {
  if (base === 'D') return state
  const map = SLOT_MAP[base], out = new Array<number>(54)
  state.forEach((id, slot) => { out[map[slot]] = map[id] })
  return out
}

/** A turn of the real cube as a turn of the cube seen from `base`, and back. Slices aren't turned by the player. */
export const moveTo = (move: Move, base: Face): Move => ({ layer: FACE_MAP[base][move.layer as Face] ?? move.layer, amount: move.amount })
export const moveBack = (move: Move, base: Face): Move => ({ layer: FACE_BACK[base][move.layer as Face] ?? move.layer, amount: move.amount })
