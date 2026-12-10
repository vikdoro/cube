import { readonly, ref, shallowRef, type Ref, type ShallowRef } from 'vue'
import { slides as slidesOf, type Slide } from '../roll/geometry'
import { follow, nextRoll, planRoll, type Hint } from '../roll/hints'
import { MOVES, roll as rollGame, scrambled, solved, stepBack as stepBackGame, type Game, type MoveId } from '../roll/model'
import { loadRoll, saveRoll } from '../roll/save'
import { rollsBucket, track, visit } from '../analytics'
import { HINTS_ENABLED } from '../flags'

/*
 * The Roll game on screen, shared: loaded once from the save, saved after each roll. A roll also notes the cube it
 * pushes over the edge, so whatever rolls (a drag, Next, stepping back) gets the same slide. Once the board is solved,
 * `scramble` deals a new full scramble and saves it; it guards itself, so the button and the keyboard can both call it.
 * `setHints` is the one place the Hints setting changes, and saves it. The hint lives here too, as every board change
 * passes through: with Hints on it exists exactly while the board is not solved, off it is null, and it is never saved
 * (a reload plans again). `next` makes the hinted roll; `stepBack` undoes the last roll (only ⌘Z / Ctrl+Z reaches it, feature 9: no Undo button).
 * Umami events too (feature 10), as every change passes through here: `solved` (once per scramble), `scramble`, `hints`,
 * and each roll counts a visit turn (step backs don't).
 * Hints are off for now (2026-12-10): while `HINTS_ENABLED` is false a saved Hints on loads off and `setHints` does nothing,
 * so no hint is ever planned; the hint code stays, ready to be turned back on.
 * Specs: docs/milestones/02-tadaroll/04-roll-board-on-screen.md, 06-scramble-once-solved.md, 07-help-sheet.md,
 * 08-hints-on-the-board.md, 09-keyboard.md, 10-analytics.md.
 */

export interface RollPlayer {
  game: Readonly<ShallowRef<Game>>
  hints: Readonly<Ref<boolean>>
  /** The cubes the last roll pushed over the edge: a new array per roll, empty until the first. */
  slides: Readonly<ShallowRef<readonly Slide[]>>
  /** The hint (feature 8): planned while Hints is on and the board is not solved, null otherwise; never saved. */
  hint: Readonly<ShallowRef<Hint | null>>
  roll: (id: MoveId) => void
  /** Makes the hinted roll (feature 8); does nothing without a hint. */
  next: () => void
  /** Takes back the last roll since the scramble (feature 8; ⌘Z / Ctrl+Z is feature 9); does nothing when there is none. */
  stepBack: () => void
  /** Deals a new full scramble once the board is solved; does nothing before. */
  scramble: () => void
  /** Turns Hints on or off and saves it; does nothing if it already is. */
  setHints: (on: boolean) => void
}

export function createRoll(): RollPlayer {
  const saved = loadRoll()
  const game = shallowRef<Game>(saved.game)
  const hints = ref(HINTS_ENABLED && saved.hints)
  const slides = shallowRef<readonly Slide[]>([])
  const hint = shallowRef<Hint | null>(hints.value ? planRoll(game.value) : null)
  // `solved` can be sent exactly while this is true: set by a scramble, cleared by the solve. In memory only, so a reload
  // of a solved board stays quiet (and one known gap, solve, roll off, reload, roll back on, sends again: accepted)
  let armed = !solved(game.value)

  // keeps the hint in step with the roll `id` that just turned the board into `game`: off, none; on a solved board
  // that is rolled on, planned afresh (so the rule "hint if Hints is on and not solved" holds); else followed
  function keepHint(id: MoveId) {
    hint.value = !hints.value ? null : hint.value ? follow(hint.value, game.value, id) : planRoll(game.value)
  }

  function roll(id: MoveId) {
    slides.value = slidesOf(game.value, id)
    game.value = rollGame(game.value, id)
    keepHint(id)
    saveRoll({ game: game.value, hints: hints.value })
    visit.turn()
    if (game.value.won && armed) {
      armed = false
      track('solved', { rolls: rollsBucket(game.value.hist.length), hints: hints.value })
    }
  }

  function scramble() {
    if (!solved(game.value)) return
    slides.value = [] // nothing slides over the edge; the cubes just glide to their new cells
    game.value = scrambled()
    hint.value = hints.value ? planRoll(game.value) : null
    saveRoll({ game: game.value, hints: hints.value })
    armed = true
    track('scramble')
  }

  // the one place Hints changes
  function setHints(on: boolean) {
    if (!HINTS_ENABLED || hints.value === on) return
    hints.value = on
    hint.value = on ? planRoll(game.value) : null
    saveRoll({ game: game.value, hints: hints.value })
    track('hints', { on })
  }

  function next() {
    const id = nextRoll(hint.value)
    if (id) roll(id)
  }

  // the roll that undoes the last one: slid like any roll, and the hint follows it (a step back on the plan moves the plan back)
  function stepBack() {
    const last = game.value.hist.at(-1)
    if (!last) return
    const id = MOVES[last].inv
    slides.value = slidesOf(game.value, id)
    game.value = stepBackGame(game.value)
    keepHint(id)
    saveRoll({ game: game.value, hints: hints.value })
  }

  return { game: readonly(game), hints: readonly(hints), slides: readonly(slides), hint: readonly(hint), roll, next, stepBack, scramble, setHints }
}

let shared: RollPlayer | undefined

/** The app's one game, made (and loaded) on first use. */
export function useRoll(): RollPlayer {
  return (shared ??= createRoll())
}
