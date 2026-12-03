import { isSolved, type CubeState, type Move } from 'flatcube'
import { isFirstLayer } from './corners'
import { isCross, isSettled } from './cross'
import { isYellowEdges } from './edges'
import { lastCornersHint, twist } from './lastCorners'
import { isLily } from './lily'
import { isTwoLayers } from './middle'
import { isYellowCross } from './yellow'

/**
 * The beginner method as one path, for the hint and the stage labels outside a drill. Each drill's hint falls back to
 * the step before when its own step's start is broken, so the last one, the last corners', leads from any position:
 * back to the furthest step still standing, then on to the solved cube.
 */
export type Stage = 'lily' | 'cross' | 'corners' | 'middle' | 'yellow' | 'edges' | 'placed' | 'solved'

export const STAGES: readonly Stage[] = ['lily', 'cross', 'corners', 'middle', 'yellow', 'edges', 'placed', 'solved']

/**
 * How far along the method the cube is: 0 for nowhere, 1 for the lily, up to 7 for the last corners in place and 8 for
 * solved. Each later step holds the earlier ones, except the lily, which the cross takes apart, and the corners in
 * place, which twisting takes apart for a while. While its petals drop the lily still counts, and while the corners
 * are twisted they do, so neither is a step back.
 */
export function level(state: CubeState) {
  if (isSolved(state)) return 8
  if (twist(state)) return 7
  if (isYellowEdges(state)) return 6
  if (isYellowCross(state)) return 5
  if (isTwoLayers(state)) return 4
  if (isFirstLayer(state)) return 3
  if (isCross(state)) return 2
  return isSettled(state) ? 1 : 0
}

/** The next quarter turn of the method from any position, or null once the cube is solved. */
export const methodHint = (state: CubeState, recent: readonly Move[] = []) => lastCornersHint(state, recent)

/** How many turns the cube may stay below its best step before that counts as going back: longer than any routine. */
export const SETTLE_TURNS = 10

/** The best step reached, and how many turns in a row the cube has been below it. */
export interface Progress { best: number; below: number }

/** Progress from a position the player didn't reach by turning, so nothing in it is announced. */
export const progressAt = (state: CubeState): Progress => ({ best: level(state), below: 0 })

/**
 * Progress after a turn, and the step it reached, if any, to announce. A routine takes the earlier steps apart for a
 * few turns and puts them back, so a step is only lost after SETTLE_TURNS turns below it, and isn't announced again
 * when the routine restores it. The lily is only announced whole, not with some petals already dropped.
 */
export function track(progress: Progress, state: CubeState): { progress: Progress; reached: Stage | null } {
  const now = level(state)
  if (now > progress.best) {
    const reached = now === 1 && !isLily(state) ? null : STAGES[now - 1]
    return { progress: { best: now, below: 0 }, reached }
  }
  if (now === progress.best) return { progress: { best: now, below: 0 }, reached: null }
  const below = progress.below + 1
  return { progress: below >= SETTLE_TURNS ? { best: now, below: 0 } : { best: progress.best, below }, reached: null }
}
