import { computed, shallowRef } from 'vue'
import { isSolved, type Face, type Move } from 'flatcube'
import { TURN_MS } from 'flatcube/board'
import { follow, methodHintFrom, trackerAt, type Stage } from '../cube/method'
import type { DrillKind } from '../cube/drills'
import { board as cube } from '../board'
import { usePractice } from './usePractice'

/**
 * The method outside a drill: the hint that leads from any position through the steps, and a short label above the
 * board when a step is reached. Outside a drill it follows whichever colour the player builds first, white until another
 * gets ahead; a drill is always white first. Labels also show during a drill, except for the drill's own goal (its done
 * sheet says that) and during the undo drill, which isn't about the steps.
 */
const practice = usePractice()

/** How long a step's label stays up. */
const LABEL_MS = 2400

/** The step each drill ends on, so its label isn't shown: the done sheet says it. Undo isn't about the steps. */
const GOAL_STAGE: Record<DrillKind, Stage | null> = {
  undo: null, lily: 'lily', cross: 'cross', corners: 'corners', middle: 'middle', yellow: 'yellow', edges: 'edges', placed: 'placed', twist: 'solved',
}

let recent: Move[] = []
let tracker = trackerAt(cube.state.value)
let timers: ReturnType<typeof setTimeout>[] = []
/** The step just reached, and the colour built first, for its wording. */
const label = shallowRef<{ stage: Stage; base: Face } | null>(null)

function clearLabel() {
  timers.forEach(clearTimeout)
  timers = []
  label.value = null
}

function announce(stage: Stage, base: Face) {
  clearLabel()
  // let the turn land first, then hold the label for a moment
  timers = [setTimeout(() => { label.value = { stage, base } }, TURN_MS), setTimeout(() => { label.value = null }, TURN_MS + LABEL_MS)]
}

/** Remember one of the player's turns, so the hint can finish a routine begun. */
function recordTurn(move: Move) {
  recent = [...recent, move].slice(-9)
}

cube.onReset(() => {
  recent = []
  tracker = trackerAt(cube.state.value, practice.drill.value ? 'D' : undefined)
  clearLabel()
})

cube.onTurnApplied(() => {
  const d = practice.drill.value
  const next = follow(tracker, cube.state.value, !!d)
  tracker = next.tracker
  if (next.reached && d?.kind !== 'undo' && (!d || GOAL_STAGE[d.kind] !== next.reached)) announce(next.reached, tracker.base)
})

/** The hint is offered outside a drill until the cube is solved. */
const canHint = computed(() => !practice.drill.value && !isSolved(cube.state.value))

function hint() {
  if (!canHint.value || cube.busy.value) return
  const move = methodHintFrom(cube.state.value, recent, tracker.base)
  if (move) cube.showArrows(move, 900) // as long as a drill's hint
}

export function useMethod() {
  return { label, canHint, hint, recordTurn }
}
