import type { DrillKind } from './cube/drills'
import type { Face } from 'flatcube'
import { COLOUR, OPPOSITE } from './cube/base'
import type { Stage } from './cube/method'
import type { Drill } from './composables/usePractice'

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

// what a drill's level counts, and the level that is a full scramble instead
type Counted = Exclude<DrillKind, 'yellow' | 'edges' | 'placed' | 'twist'>
const COUNTS: Record<Counted, string> = { undo: 'move', lily: 'petal', cross: 'petal', corners: 'corner', middle: 'edge' }
const FULL_SCRAMBLE: Record<Counted, number | null> = { undo: null, lily: 4, cross: 5, corners: 5, middle: 5 }
// the yellow cross counts no pieces: each level is the shape it starts from
const SHAPES = ['a line', 'an L', 'a dot', 'any shape']
// nor do the yellow edges: each level is the pair that can match
const PAIRS = ['a pair side by side', 'a pair across', 'any order']
// the yellow corners in place: how many already are
const PLACED = ['one in place', 'none in place', 'either']

/**
 * A drill's level in a few words: "2 moves" to undo, "2 petals", "2 corners", "2 edges" or "full scramble"; for the
 * yellow cross the shape it starts from, "an L" or "any shape"; for the yellow edges "a pair across" or "any order";
 * for placing the corners "one in place" or "either"; for twisting them the corners twisted, "2 corners" to "4 corners".
 */
export function levelName(kind: DrillKind, level: number) {
  if (kind === 'yellow') return SHAPES[level - 1]
  if (kind === 'edges') return PAIRS[level - 1]
  if (kind === 'placed') return PLACED[level - 1]
  if (kind === 'twist') return plural(level + 1, 'corner')
  return level === FULL_SCRAMBLE[kind] ? 'full scramble' : plural(level, COUNTS[kind])
}

const TITLES: Record<Exclude<DrillKind, 'undo'>, string> = {
  lily: 'White lily', cross: 'White cross', corners: 'White corners', middle: 'Middle layer', yellow: 'Yellow cross', edges: 'Yellow edges',
  placed: 'Yellow corners', twist: 'Corner twists',
}

export const drillTitle = (d: Drill) =>
  d.kind === 'undo' ? `Undo ${levelName('undo', d.level)}` : `${TITLES[d.kind]} · ${levelName(d.kind, d.level)}`

/** What the player has done once the drill's goal is reached. */
export const doneTitle = (d: Drill) => `${{ undo: 'Solved', lily: 'Lily', cross: 'Cross', corners: 'Corners', middle: 'Middle layer', yellow: 'Yellow cross', edges: 'Yellow edges', placed: 'Corners in place', twist: 'Solved' }[d.kind]} in ${plural(d.moves, 'move')}`

/** The label shown for a moment when the player reaches a step of the method, built from `base` (white by default). */
export function stageLabel(stage: Stage, base: Face = 'D') {
  const first = capital(COLOUR[base]), last = capital(COLOUR[OPPOSITE[base]])
  const words: Record<Stage, string> = {
    lily: `${first} lily`, cross: `${first} cross`, corners: `${first} corners`, middle: 'Middle layer',
    yellow: `${last} cross`, edges: `${last} edges`, placed: `${last} corners in place`, solved: 'Solved',
  }
  return `✓ ${words[stage]}`
}

const capital = (word: string) => word[0].toUpperCase() + word.slice(1)

// Tadaroll (milestone 2); the 3×3 wording above goes with the 3×3 in feature 5
/** The app's name: the top bar and the page title. */
export const TITLE = 'Tadaroll'
/** What the board is, for a screen reader. */
export const BOARD_LABEL = 'Four cubes. Drag a row or column to roll it.'
