import { shallowRef } from 'vue'
import { inverse, type Move } from 'flatcube'
import { UNDO_MS } from 'flatcube/board'
import { scramble as scrambled } from '../cube/drills'
import { board as cube } from '../board'
import { track, visit } from '../analytics'
import { useMethod } from './useMethod'
import { usePractice } from './usePractice'

/**
 * The player's own turns, and undoing them. Undo shows under the board the moment a turn is made, for two seconds. Each tap
 * turns the last one back, and Undo shows again for the one before.
 */
const practice = usePractice()
const method = useMethod()

/** The player's turns that can still be undone, newest last. */
const undoable: Move[] = []
const undoOffered = shallowRef(false)
/** How many turns the player has made since the cube was last reset, undoing included. */
const turnsMade = shallowRef(0)
let timers: ReturnType<typeof setTimeout>[] = []

function hideUndo() {
  timers.forEach(clearTimeout)
  timers = []
  undoOffered.value = false
}

function offerUndo() {
  hideUndo()
  if (!undoable.length || practice.drill.value?.done) return
  undoOffered.value = true
  timers = [setTimeout(hideUndo, UNDO_MS)]
}

function playerTurn(move: Move, undoing = false) {
  hideUndo()
  if (!undoing) undoable.push(move)
  turnsMade.value++
  if (!undoing) visit.turn()
  practice.recordTurn(move)
  method.recordTurn(move)
  cube.turn(move, true)
  offerUndo()
}

function undo() {
  if (!undoable.length || practice.drill.value?.done) return // a tap while the turn plays queues behind it
  playerTurn(inverse(undoable.pop()!), true)
}

/** Scramble the solved cube from the top bar. */
function scramble() {
  cube.reset(scrambled(cube.state.value))
  track('scramble')
}

cube.onReset(() => { undoable.length = 0; turnsMade.value = 0; hideUndo() })

export function usePlayer() {
  return { undoOffered, turnsMade, playerTurn, undo, hideUndo, scramble }
}
