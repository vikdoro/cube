import { readonly, ref, shallowRef, type Ref, type ShallowRef } from 'vue'
import { slides as slidesOf, type Slide } from '../roll/geometry'
import { roll as rollGame, scrambled, solved, type Game, type MoveId } from '../roll/model'
import { loadRoll, saveRoll } from '../roll/save'

/*
 * The Roll game on screen, shared: loaded once from the save, saved after each roll. A roll also notes the cube it
 * pushes over the edge, so whatever rolls (a drag now, Next and the keyboard later) gets the same slide. Once the board
 * is solved, `scramble` deals a new full scramble and saves it; it guards itself, so the button and the keyboard can
 * both call it. `setHints` is the one place the Hints setting changes, and saves it. Specs: docs/milestones/02-tadaroll/
 * 04-roll-board-on-screen.md, 06-scramble-once-solved.md, 07-help-sheet.md.
 */

export interface RollPlayer {
  game: Readonly<ShallowRef<Game>>
  hints: Readonly<Ref<boolean>>
  /** The cubes the last roll pushed over the edge: a new array per roll, empty until the first. */
  slides: Readonly<ShallowRef<readonly Slide[]>>
  roll: (id: MoveId) => void
  /** Deals a new full scramble once the board is solved; does nothing before. */
  scramble: () => void
  /** Turns Hints on or off and saves it; does nothing if it already is. */
  setHints: (on: boolean) => void
}

export function createRoll(): RollPlayer {
  const saved = loadRoll()
  const game = shallowRef<Game>(saved.game)
  const hints = ref(saved.hints)
  const slides = shallowRef<readonly Slide[]>([])

  function roll(id: MoveId) {
    slides.value = slidesOf(game.value, id)
    game.value = rollGame(game.value, id)
    saveRoll({ game: game.value, hints: hints.value })
  }

  function scramble() {
    if (!solved(game.value)) return
    slides.value = [] // nothing slides over the edge; the cubes just glide to their new cells
    game.value = scrambled()
    // feature 8 plans the hint here, if `hints`
    saveRoll({ game: game.value, hints: hints.value })
  }

  // the one place Hints changes
  function setHints(on: boolean) {
    if (hints.value === on) return
    hints.value = on
    // feature 8 plans the hint here when on and the board is not solved, and drops it when off; feature 10 sends the event
    saveRoll({ game: game.value, hints: hints.value })
  }

  return { game: readonly(game), hints: readonly(hints), slides: readonly(slides), roll, scramble, setHints }
}

let shared: RollPlayer | undefined

/** The app's one game, made (and loaded) on first use. */
export function useRoll(): RollPlayer {
  return (shared ??= createRoll())
}
