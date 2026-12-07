import { prefersReducedMotion } from 'flatcube/board'
import { computed, readonly, shallowRef, type ComputedRef, type Ref } from 'vue'
import { OPENINGS, titleAt, typedAt, type OpeningVersion, type Title } from '../opening'
import { loadOpeningSeen, saveOpeningSeen } from '../storage'

/*
 * Where the opening has got to, shared because several parts of the app care: the component that draws it, the
 * keyboard and the top bar (which ignore input until it ends) and, later, the title that types in and the skip. No DOM
 * and no animation frames here: the component feeds it the clock, so it is plain state that tests can drive.
 */

export interface OpeningPlayer {
  /** Which version is playing (or will play); the one chosen at load, 'full' when there is no opening. */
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
  /** Jump to the end at once (skip, feature 5); counts as seen if the opening had started. */
  finish: () => void
}

/** What the app knows at load that decides the opening: see 04-short-opening.md. */
export interface OpeningSetup {
  /** The first visit's opening has been seen (ended or skipped) on an earlier visit. */
  seen: boolean
  /** `prefers-reduced-motion: reduce`: no opening at all. */
  reducedMotion: boolean
  /** Remember that the opening has been seen; called once, when a started opening ends (feature 5: or is skipped). */
  markSeen: () => void
}

/** Which version to play, or null for none: reduced motion skips the opening, a seen one gets the short version. */
export function chooseOpening(seen: boolean, reducedMotion: boolean): OpeningVersion | null {
  return reducedMotion ? null : seen ? 'short' : 'full'
}

export function createOpening(setup: Partial<OpeningSetup> = {}): OpeningPlayer {
  const { seen = false, reducedMotion = false, markSeen = () => {} } = setup
  const chosen = chooseOpening(seen, reducedMotion)
  const version = shallowRef<OpeningVersion>(chosen ?? 'full')
  const ms = shallowRef(chosen ? 0 : OPENINGS.full.ms)
  // `began` stops a second start; `started` is whether the opening has really played (finish() sets `began` but not
  // this); `ended` is what lets input through. Playing from creation, not from `start`, leaves no gap before the
  // component mounts in which a fast tap or key could get through. With no opening (reduced motion) it is over at
  // creation, so the very first render is the live board, with no frame of the overlay
  let began = !chosen, started = false, startedAt = 0
  const ended = shallowRef(!chosen)

  /** The one way an opening ends; a started one counts as seen, and storage trouble can't hold it up. */
  function end() {
    ms.value = OPENINGS[version.value].ms
    ended.value = true
    if (!started) return
    try { markSeen() } catch { /* remembering is a nicety; the opening is over either way */ }
  }

  function start(v: OpeningVersion, now: number) {
    if (began || ended.value) return
    began = started = true
    version.value = v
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
    const duration = OPENINGS[version.value].ms
    ms.value = Math.min(duration, Math.max(0, now - startedAt))
    if (ms.value >= duration) end()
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

const shared = createOpening({ seen: loadOpeningSeen(), reducedMotion: prefersReducedMotion(), markSeen: saveOpeningSeen })

/** The app's one opening. */
export function useOpening(): OpeningPlayer {
  return shared
}
