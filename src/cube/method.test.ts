import { describe, expect, it } from 'vitest'
import { applyMove, applyMoves, SOLVED, type Move } from 'flatcube'
import { randomTurns, scramble } from './drills'
import { level, methodHint, progressAt, SETTLE_TURNS, STAGES, track, type Stage } from './method'

// a seeded random, so a failure can be replayed
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

/**
 * Follow the hint from `state`, with an off-plan turn every `strayEvery` turns during the first 60 (a stray in every
 * nine-turn routine would never let one finish). Returns the stages announced.
 */
function play(state: ReturnType<typeof scramble>, random: () => number, strayEvery = 0) {
  let progress = progressAt(state), recent: Move[] = [], turns = 0
  const reached: Stage[] = []
  for (;;) {
    let move = methodHint(state, recent)
    if (!move) break
    if (strayEvery && turns < 60 && turns % strayEvery === strayEvery - 1) move = randomTurns(1, random)[0]
    state = applyMove(state, move)
    recent = [...recent, move].slice(-9)
    const next = track(progress, state)
    progress = next.progress
    if (next.reached) reached.push(next.reached)
    if (++turns > 2000) throw new Error('the hint goes round in circles')
  }
  return { state, reached, turns }
}

describe('the method', () => {
  it('counts the solved cube as past every step and a scramble as none', () => {
    expect(level(SOLVED)).toBe(8)
    expect(level(scramble(SOLVED, seeded(1)))).toBe(0)
  })

  it('leads from any scramble to the solved cube, announcing each step once and in order', () => {
    const random = seeded(7)
    for (let i = 0; i < 100; i++) {
      const { state, reached } = play(scramble(SOLVED, random), random)
      expect(level(state)).toBe(8)
      // a step can come for free with the one before, and with a white edge already home the cross is made from part
      // of a lily, which isn't announced: so some steps may be missing, but none twice and none out of order
      const order = reached.map(s => STAGES.indexOf(s))
      expect(order).toEqual([...new Set(order)].sort())
      expect(reached).toContain('cross')
      expect(reached[reached.length - 1]).toBe('solved')
    }
  })

  it('finds its way back after turns off the plan', () => {
    const random = seeded(11)
    for (let i = 0; i < 60; i++) {
      const { state, reached } = play(scramble(SOLVED, random), random, 7 + (i % 5))
      expect(level(state)).toBe(8)
      expect(reached[reached.length - 1]).toBe('solved')
    }
  })

  it('leads back to the furthest step left when a few turns break later ones', () => {
    const random = seeded(3)
    for (let i = 0; i < 40; i++) {
      const { state } = play(applyMoves(SOLVED, randomTurns(3, random)), random)
      expect(level(state)).toBe(8)
    }
  })
})

describe('stage labels', () => {
  const broken = applyMoves(SOLVED, randomTurns(6, seeded(5)))

  it("doesn't announce a position the player didn't turn to", () => {
    expect(progressAt(SOLVED)).toEqual({ best: 8, below: 0 })
  })

  it('keeps a step through a routine that breaks it for a while, then lets it go', () => {
    let progress = progressAt(SOLVED)
    for (let i = 1; i < SETTLE_TURNS; i++) progress = track(progress, broken).progress
    expect(progress.best).toBe(8)
    // coming back within a routine's length isn't news
    expect(track(progress, SOLVED).reached).toBeNull()
    progress = track(progress, broken).progress
    expect(progress.best).toBe(level(broken))
    // after a real step back, reaching it again is
    expect(track(progress, SOLVED).reached).toBe('solved')
  })
})
