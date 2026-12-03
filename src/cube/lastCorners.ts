import { applyMove, applyMoves, faceOf, inverse, isSolved, pieceSlots, sameMove, SLOTS, SOLVED, type CubeState, type Face, type Move } from 'flatcube'
import { edgesHint, isYellowEdges } from './edges'
import { isTwoLayers } from './middle'

/**
 * The last corners: with the yellow edges home, first put each yellow corner in its own place, whichever way it is
 * twisted, then twist each one until yellow is on top. Yellow is U on the cube, white D.
 *
 * Placing: a corner already in place goes on the right of the side the routine is worked from, with eight turns: yellow,
 * the right side, yellow back, the left side back, yellow, the right side back, yellow back, the left side. That keeps
 * the corner on the right and cycles the other three, so once or twice puts them all in. With none in place, it works
 * from any side and leaves one in place.
 *
 * Twisting: with a corner to twist on the right of the side worked from, four turns: the right side back, white back,
 * the right side, white, done twice or four times until yellow is on top. The first two layers look broken in between,
 * which is expected. Then turn only yellow to bring the next corner to twist into the same place, and repeat. Once all
 * are twisted the first two layers are back, and a last turn of yellow finishes the cube.
 *
 * The method's last two drills come from here too: placing, from the yellow edges home, and twisting, from every corner
 * in place.
 */

const SIDES: Face[] = ['F', 'R', 'B', 'L']
// the side to the right of each side, looking at it from outside with U up, and the side opposite
const RIGHT: Record<Face, Face> = { F: 'R', R: 'B', B: 'L', L: 'F', U: 'U', D: 'D' }
const OPPOSITE: Record<Face, Face> = { F: 'B', B: 'F', R: 'L', L: 'R', U: 'D', D: 'U' }

const turn = (layer: Face, amount: Move['amount'] = 1): Move => ({ layer, amount })
const undo = (state: CubeState, moves: readonly Move[]) => applyMoves(state, [...moves].reverse().map(inverse))

/** The eight placing turns worked from side `x`: they keep the corner on its right and cycle the other three. */
export const placing = (x: Face): Move[] => {
  const r = RIGHT[x], l = OPPOSITE[r]
  return [turn('U'), turn(r), turn('U', 3), turn(l, 3), turn('U'), turn(r, 3), turn('U', 3), turn(l)]
}

/** The four twisting turns worked from side `x`: twice twists the corner on its right once round. */
export const twisting = (x: Face): Move[] => {
  const r = RIGHT[x]
  return [turn(r, 3), turn('D', 3), turn(r), turn('D')]
}

// each side's corner on yellow: the U sticker of the corner on its right
const CORNER = Object.fromEntries(SIDES.map(x => [x, SLOTS.find(s => s.face === 'U' && pieceSlots(s.index).length === 3 &&
  pieceSlots(s.index).some(o => SLOTS[o].face === x) && pieceSlots(s.index).some(o => SLOTS[o].face === RIGHT[x]))!.index])) as Record<Face, number>

const facesAt = (state: CubeState, slot: number) => pieceSlots(slot).map(o => faceOf(state[o])).sort().join('')
const homeFaces = (slot: number) => pieceSlots(slot).map(o => SLOTS[o].face).sort().join('')

/** The sides whose corner on yellow is in its own place, whichever way it is twisted. */
const inPlace = (state: CubeState) => SIDES.filter(x => facesAt(state, CORNER[x]) === homeFaces(CORNER[x]))

/** Whether the corner on the right of `x` has yellow on top. */
const upright = (state: CubeState, x: Face) => faceOf(state[CORNER[x]]) === 'U'

/** The yellow edges home and every yellow corner in its own place, however twisted. */
export const isPlaced = (state: CubeState) => isYellowEdges(state) && inPlace(state).length === 4

/** Twisting in progress: where it is worked from, how many goes of four and how many turns of the next are done, and the yellow turn that lines the corners up. */
export interface Twist { side: Face; goes: number; turns: number; yellow: number }

// the turns that may already be done while twisting, shortest first: up to five goes of four, then part of the next
const DONE = Array.from({ length: 24 }, (_, i) => ({ goes: Math.floor(i / 4), turns: i % 4 }))

const yellowTurned = (state: CubeState, n: number) => applyMoves(state, Array.from({ length: n }, () => turn('U')))

const cache = new Map<string, Twist | null>()

/**
 * Where the cube is in the twisting, or null if it isn't twisting: some goes of four from one side, undone, leave the
 * first two layers and yellow edges home and the corners in place, after a turn of yellow. Six goes twist back to the
 * start, so five are the most there can be.
 */
export function twist(state: CubeState): Twist | null {
  const key = state.join()
  if (cache.has(key)) return cache.get(key)!
  let found: Twist | null = null
  // twisting leaves the yellow edges on top, but for the one a turn of the right side takes away
  const onTop = SLOTS.filter(s => s.face === 'U' && pieceSlots(s.index).length === 2 && faceOf(state[s.index]) === 'U').length
  if (onTop >= 3) {
    search: for (const { goes, turns } of DONE) {
      for (const side of SIDES) {
        const moves = twisting(side)
        const before = undo(state, [...Array.from({ length: goes }, () => moves).flat(), ...moves.slice(0, turns)])
        if (!isTwoLayers(before)) continue
        for (const yellow of [0, 1, 2, 3]) {
          if (isPlaced(yellowTurned(before, yellow))) { found = { side, goes, turns, yellow }; break search }
        }
      }
    }
  }
  if (cache.size > 500) cache.clear()
  cache.set(key, found)
  return found
}

/** The next twisting turn, given where the twisting is. */
function twistHint(state: CubeState, t: Twist): Move | null {
  const moves = twisting(t.side)
  if (t.turns) return moves[t.turns]
  if (!upright(state, t.side)) return moves[0]
  if (!t.goes && SIDES.every(x => upright(state, x))) {
    // all twisted: line yellow up, the shorter way
    return t.yellow ? turn('U', t.yellow === 3 ? 3 : 1) : null
  }
  // bring a corner still to twist into the place worked from, turning only yellow
  const n = [1, 3, 2].find(n => !upright(yellowTurned(state, n), t.side))
  return n ? turn('U', n === 3 ? 3 : 1) : moves[0]
}

/** The side placing is worked from: the one with a corner in place on its right, or any if none is. */
const placingSide = (state: CubeState) => inPlace(state)[0] ?? 'F'

/** The next turn of eight placing turns begun, if the last turns are their start. */
function placingInProgress(state: CubeState, recent: readonly Move[]): Move | null {
  for (let k = Math.min(7, recent.length); k > 0; k--) {
    const tail = recent.slice(-k)
    const before = undo(state, tail)
    if (!isYellowEdges(before) || isPlaced(before)) continue
    // every placing begins with the same yellow turn, so only the side the hint works from counts
    const moves = placing(placingSide(before))
    if (tail.every((move, j) => sameMove(move, moves[j]))) return moves[k]
  }
  return null
}

/**
 * The next quarter turn of the method's last step, or null once the cube is solved. `recent` are the player's last
 * turns (seven are enough), so eight placing turns begun are finished. Without the yellow edges it is their hint,
 * which makes them first.
 */
export function lastCornersHint(state: CubeState, recent: readonly Move[] = []): Move | null {
  if (isSolved(state)) return null
  // placing first: one turn before its eighth, the cube also looks like one turn into twisting from the corners in place
  const going = placingInProgress(state, recent)
  if (going) return going
  const t = twist(state)
  if (t) return twistHint(state, t)
  if (!isYellowEdges(state)) return edgesHint(state, recent)
  return placing(placingSide(state))[0]
}

/** How many yellow corners are twisted, yellow not on top, wherever they are. */
export const twistedCount = (state: CubeState) => SIDES.filter(x => !upright(state, x)).length

/** How many yellow corners are in their own places, however twisted. */
export const inPlaceCount = (state: CubeState) => inPlace(state).length

/** How many turns it takes to follow the hint from here until `done`. */
function turnsUntil(state: CubeState, done: (state: CubeState) => boolean) {
  let turns = 0, recent: Move[] = []
  while (!done(state)) {
    const move = lastCornersHint(state, recent)
    if (!move) break
    state = applyMove(state, move)
    recent = [...recent, move].slice(-7)
    turns++
  }
  return turns
}

/** How many turns the placing takes from here, the yellow edges home, to every corner in place. */
export const placedTurns = (state: CubeState) => turnsUntil(state, isPlaced)

/** How many turns the twisting takes from here, every corner in place, to the solved cube. */
export const twistTurns = (state: CubeState) => turnsUntil(state, isSolved)

/** How many corners each placing level starts with in place; the last level is either. */
const LEVEL_IN_PLACE: Record<number, number | null> = { 1: 1, 2: 0, 3: null }

/**
 * A placing puzzle from a full scramble: it puts the yellow edges home, then works the eight placing turns from random
 * sides until the corners in place are the ones `level` asks for (1 one in place, 2 none, 3 either). The corners are
 * twisted however the scramble left them.
 */
export function placedPuzzle(scrambled: () => CubeState, level: number, random = Math.random): CubeState {
  const wanted = LEVEL_IN_PLACE[level]
  for (;;) {
    let state = scrambled(), recent: Move[] = []
    for (let move = edgesHint(state); move; move = edgesHint(state, recent)) {
      state = applyMove(state, move)
      recent = [...recent, move].slice(-8)
    }
    for (let tries = 0; tries < 20; tries++) {
      const n = inPlace(state).length
      if (wanted === null ? n < 4 : n === wanted) return state
      state = applyMoves(state, placing(SIDES[Math.floor(random() * 4)]))
    }
  }
}

/**
 * A twisting puzzle: every corner in place and `level + 1` of them twisted (2, 3 or 4). It twists the corners from a
 * solved cube with the routine itself, two goes of four for one twist and four for the other way, turning yellow in
 * between. The twists add up to whole turns, or the first two layers wouldn't come back.
 */
export function twistPuzzle(level: number, random = Math.random): CubeState {
  const wanted = level + 1
  for (;;) {
    // how each corner is twisted: 0 not at all, 1 one way, 2 the other
    const twists = SIDES.map(() => Math.floor(random() * 3))
    if (twists.filter(Boolean).length !== wanted || twists.reduce((a, b) => a + b, 0) % 3) continue
    const moves = twists.flatMap(t => [...Array.from({ length: 2 * t }, () => twisting('F')).flat(), turn('U')])
    return applyMoves(SOLVED, moves)
  }
}
