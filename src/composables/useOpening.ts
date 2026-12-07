import { computed, readonly, shallowRef, type ComputedRef, type Ref } from 'vue'
import { OPENINGS, titleAt, typedAt, type OpeningVersion, type Title } from '../opening'

/*
 * Where the opening has got to, shared because several parts of the app care: the component that draws it, the
 * keyboard and the top bar (which ignore input until it ends) and, later, the title that types in and the skip. No DOM
 * and no animation frames here: the component feeds it the clock, so it is plain state that tests can drive.
 */

export interface OpeningPlayer {
  /** Which version is playing (or will play); 'full' until `start` says otherwise. */
  version: Readonly<Ref<OpeningVersion>>
  /** How far into the version it is, in ms, clamped to [0, its duration]. */
  ms: Readonly<Ref<number>>
  /** True from page load until the opening ends: the board, keyboard and top bar ignore input meanwhile. */
  playing: ComputedRef<boolean>
  /** Letters of "Tada" shown now (for the title, feature 3). */
  typed: ComputedRef<number>
  /** The title's letters now, for the top bar while the opening plays (feature 3). */
  title: ComputedRef<Title>
  /** Begin playing `version` at time `now` (ms, as `performance.now()`). Only the first call per page load counts. */
  start: (version: OpeningVersion, now: number) => void
  /** Advance to time `now`; ends the opening once its duration has passed. Ignored before `start` and after the end. */
  tick: (now: number) => void
  /** Jump to the end at once (reduced motion, skip: features 4 and 5). */
  finish: () => void
}

export function createOpening(): OpeningPlayer {
  const version = shallowRef<OpeningVersion>('full')
  const ms = shallowRef(0)
  // `began` stops a second start; `ended` is what lets input through. Playing from creation, not from `start`, leaves
  // no gap before the component mounts in which a fast tap or key could get through
  let began = false, startedAt = 0
  const ended = shallowRef(false)

  function start(v: OpeningVersion, now: number) {
    if (began || ended.value) return
    began = true
    version.value = v
    startedAt = now
    ms.value = 0
  }
  function finish() {
    began = true
    ms.value = OPENINGS[version.value].ms
    ended.value = true
  }
  function tick(now: number) {
    if (!began || ended.value) return
    const end = OPENINGS[version.value].ms
    ms.value = Math.min(end, Math.max(0, now - startedAt))
    if (ms.value >= end) ended.value = true
  }

  return {
    version: readonly(version),
    ms: readonly(ms),
    playing: computed(() => !ended.value),
    typed: computed(() => typedAt(version.value, ms.value)),
    title: computed(() => titleAt(version.value, ms.value)),
    start, tick, finish,
  }
}

const shared = createOpening()

/** The app's one opening. */
export function useOpening(): OpeningPlayer {
  return shared
}
