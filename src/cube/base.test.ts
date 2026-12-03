import { describe, expect, it } from 'vitest'
import { applyMove, applyMoves, FACES, faceOf, isSolved, SLOTS, SOLVED } from 'flatcube'
import { randomTurns, scramble } from './drills'
import { COLOUR, moveBack, moveTo, OPPOSITE, seenFrom } from './base'

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

describe('seeing the cube from another colour', () => {
  it('puts the base colour at the bottom and its opposite on top, and keeps solved solved', () => {
    for (const base of FACES) {
      const seen = seenFrom(SOLVED, base)
      expect(isSolved(seen)).toBe(true)
      // the sticker now in the bottom centre is the base's own centre
      const downCentre = SLOTS.find(s => s.face === 'D' && s.pos.filter(c => c === 0).length === 2)!.index
      const upCentre = SLOTS.find(s => s.face === 'U' && s.pos.filter(c => c === 0).length === 2)!.index
      const real = seenFrom(scramble(SOLVED, seeded(1)), base)
      expect(faceOf(real[downCentre])).toBe('D')
      expect(faceOf(real[upCentre])).toBe('U')
      expect(OPPOSITE[OPPOSITE[base]]).toBe(base)
      expect(COLOUR[base]).toBeTruthy()
    }
  })

  it('turns a turn of the real cube into the same turn of the cube seen from the base', () => {
    const random = seeded(3)
    for (const base of FACES) {
      const state = scramble(SOLVED, random)
      for (const move of randomTurns(6, random)) {
        expect(applyMove(seenFrom(state, base), moveTo(move, base))).toEqual(seenFrom(applyMove(state, move), base))
        expect(moveBack(moveTo(move, base), base)).toEqual(move)
      }
    }
  })

  it('reads a cube solved from any colour as the same for every base', () => {
    const turned = applyMoves(SOLVED, randomTurns(5, seeded(9)))
    for (const base of FACES) expect(isSolved(seenFrom(turned, base))).toBe(isSolved(turned))
  })
})
