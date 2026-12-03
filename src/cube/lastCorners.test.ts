import { describe, expect, it } from 'vitest'
import { applyMove, applyMoves, isSolved, SOLVED, type Face, type Move } from 'flatcube'
import { randomTurns, scramble } from './drills'
import { edgesHint, isYellowEdges } from './edges'
import { isTwoLayers } from './middle'
import { isPlaced, lastCornersHint, placing, twist, twisting } from './lastCorners'

const SIDES: Face[] = ['F', 'R', 'B', 'L']
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const U = (amount: Move['amount'] = 1): Move => ({ layer: 'U', amount })

/** Follow the hint to the solved cube; returns the turns taken. */
function solve(state: ReturnType<typeof scramble>, recent: Move[] = []) {
  let turns = 0
  for (let move = lastCornersHint(state, recent); move; move = lastCornersHint(state, recent)) {
    state = applyMove(state, move)
    recent = [...recent, move].slice(-9)
    if (++turns > 300) throw new Error('the hint goes round in circles')
  }
  expect(isSolved(state)).toBe(true)
  return turns
}

/** A position with the yellow edges home, from a scramble. */
function yellowEdges(random: () => number) {
  let state = scramble(SOLVED, random), recent: Move[] = []
  for (let move = edgesHint(state); move; move = edgesHint(state, recent)) {
    state = applyMove(state, move)
    recent = [...recent, move].slice(-9)
  }
  expect(isYellowEdges(state)).toBe(true)
  return state
}

describe('the routines', () => {
  it('placing keeps the corner on the right and leaves the rest of the cube alone', () => {
    for (const x of SIDES) {
      const state = applyMoves(SOLVED, placing(x))
      expect(isYellowEdges(state)).toBe(true)
      expect(isPlaced(state)).toBe(false)
      expect(isPlaced(applyMoves(state, [...placing(x), ...placing(x)]))).toBe(true)
    }
  })

  it('twisting twice turns one corner and breaks the first two layers; six times is nothing', () => {
    for (const x of SIDES) {
      const twice = applyMoves(SOLVED, [...twisting(x), ...twisting(x)])
      expect(isTwoLayers(twice)).toBe(false)
      expect(twist(twice)).toMatchObject({ side: x, goes: 2, turns: 0 })
      expect(isSolved(applyMoves(SOLVED, Array.from({ length: 6 }, () => twisting(x)).flat()))).toBe(true)
    }
  })
})

describe('the last corners hint', () => {
  it('solves the cube from the yellow edges', () => {
    const random = seeded(2)
    for (let i = 0; i < 60; i++) solve(yellowEdges(random))
  })

  it('finishes twisting begun anywhere, with yellow turned in between', () => {
    const random = seeded(4)
    for (let i = 0; i < 60; i++) {
      // twist two corners from one side, turning yellow between them, and stop part way
      const side = SIDES[i % 4], moves = twisting(side)
      const done = [...moves, ...moves, U(1 + (i % 3) as Move['amount']), ...moves, ...moves, ...moves, ...moves]
      const state = applyMoves(SOLVED, done.slice(0, 1 + Math.floor(random() * done.length)))
      expect(twist(state)).not.toBeNull()
      solve(state)
    }
  })

  it('recovers from a turn off the plan while twisting', () => {
    const random = seeded(6)
    for (let i = 0; i < 40; i++) {
      const moves = twisting(SIDES[i % 4])
      solve(applyMoves(SOLVED, [...moves, ...moves, U(), ...moves, ...randomTurns(1, random)]))
    }
  })

  it('leads back from a few turns that break the last layer', () => {
    const random = seeded(8)
    for (let i = 0; i < 40; i++) solve(applyMoves(SOLVED, randomTurns(4, random)))
  })
})
