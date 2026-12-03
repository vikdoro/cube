import { computed, shallowRef } from 'vue'
import type { Move } from 'flatcube'
import { TURN_MS } from 'flatcube/board'
import { level, methodHint, progressAt, track, type Stage } from '../cube/method'
import { board as cube } from '../board'
import { usePractice } from './usePractice'

/**
 * The method outside a drill: the hint that leads from any position through the steps, and a short label above the
 * board when a step is reached. Labels also show during a drill, except for the drill's own goal (its done sheet says
 * that) and during the undo drill, which isn't about the steps.
 */
const practice = usePractice()

/** How long a step's label stays up. */
const LABEL_MS = 2400

let recent: Move[] = []
let progress = progressAt(cube.state.value)
let timers: ReturnType<typeof setTimeout>[] = []
const label = shallowRef<Stage | null>(null)

function clearLabel() {
  timers.forEach(clearTimeout)
  timers = []
  label.value = null
}

function announce(stage: Stage) {
  clearLabel()
  // let the turn land first, then hold the label for a moment
  timers = [setTimeout(() => { label.value = stage }, TURN_MS), setTimeout(() => { label.value = null }, TURN_MS + LABEL_MS)]
}

/** Remember one of the player's turns, so the hint can finish a routine begun. */
function recordTurn(move: Move) {
  recent = [...recent, move].slice(-9)
}

cube.onReset(() => { recent = []; progress = progressAt(cube.state.value); clearLabel() })

cube.onTurnApplied(() => {
  const next = track(progress, cube.state.value)
  progress = next.progress
  const d = practice.drill.value
  if (next.reached && d?.kind !== 'undo' && d?.kind !== next.reached) announce(next.reached)
})

/** The hint is offered outside a drill until the method runs out: the last corners aren't in yet. */
const canHint = computed(() => !practice.drill.value && level(cube.state.value) < 6)

function hint() {
  if (!canHint.value || cube.busy.value) return
  const move = methodHint(cube.state.value, recent)
  if (move) cube.showArrows(move, 900) // as long as a drill's hint
}

export function useMethod() {
  return { label, canHint, hint, recordTurn }
}
