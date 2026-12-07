import { prefersReducedMotion } from 'flatcube/board'
import { computed, readonly, shallowRef, type ComputedRef, type Ref } from 'vue'
import { OPENING, titleAt, typedAt, type Title } from '../opening'

/*
 * Where the opening has got to, shared because several parts of the app care: the component that draws it, the
 * keyboard and the top bar (which ignore input until it ends) and, later, the title that types in and the skip. No DOM
 * and no animation frames here: the component feeds it the clock, so it is plain state that tests can drive.
 */

export interface OpeningPlayer {
  /** How far into the opening it is, in ms, clamped to [0, its duration]. */
  ms: Readonly<Ref<number>>
  /** True from page load until the opening ends: the board, keyboard and top bar ignore input meanwhile. */
  playing: ComputedRef<boolean>
  /** Letters of "Tada" shown now (for the title, feature 3). */
  typed: ComputedRef<number>
  /** The title's letters now, for the top bar while the opening plays (feature 3). */
  title: ComputedRef<Title>
  /** Begin playing at time `now` (ms, as `performance.now()`). Only the first call per page load counts. */
  start: (now: number) => void
  /** Advance to time `now`; ends the opening once its duration has passed. Ignored before `start` and after the end. */
  tick: (now: number) => void
  /** Jump to the end at once (skip, feature 5). */
  finish: () => void
}

/** What the app knows at load that decides the opening: see 04-short-opening.md. */
export interface OpeningSetup {
  /** `prefers-reduced-motion: reduce`: no opening at all. */
  reducedMotion: boolean
}

export function createOpening(setup: Partial<OpeningSetup> = {}): OpeningPlayer {
  const { reducedMotion = false } = setup
  const ms = shallowRef(reducedMotion ? OPENING.ms : 0)
  // `began` stops a second start; `ended` is what lets input through. Playing from creation, not from `start`, leaves
  // no gap before the component mounts in which a fast tap or key could get through. With reduced motion it is over at
  // creation, so the very first render is the live board, with no frame of the overlay
  let began = reducedMotion, startedAt = 0
  const ended = shallowRef(reducedMotion)

  /** The one way an opening ends. */
  function end() {
    ms.value = OPENING.ms
    ended.value = true
  }

  function start(now: number) {
    if (began || ended.value) return
    began = true
    startedAt = now
    ms.value = 0
  }
  function finish() {
    if (ended.value) return
    began = true
    end()
  }
  function tick(now: number) {
    if (!began || ended.value) return
    ms.value = Math.min(OPENING.ms, Math.max(0, now - startedAt))
    if (ms.value >= OPENING.ms) end()
  }

  return {
    ms: readonly(ms),
    playing: computed(() => !ended.value),
    typed: computed(() => typedAt(ms.value)),
    title: computed(() => titleAt(ms.value)),
    start, tick, finish,
  }
}

const shared = createOpening({ reducedMotion: prefersReducedMotion() })

/** The app's one opening. */
export function useOpening(): OpeningPlayer {
  return shared
}
