import { describe, expect, it } from 'vitest'
import source from './geometry.ts?raw'
import { centre, COLOUR_NAME, CUBE_WIDTH, PITCH, sideColours, SIDES, slides } from './geometry'
import { firstGame, home, MOVE_IDS, MOVES, rolled, SOLVED, turned, type Board, type MoveId } from './model'

const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o) }
  return o
}

describe('where the cubes sit', () => {
  it('puts the four cells on a 49% pitch, 1% in from the edge, as the prototype does', () => {
    expect(PITCH).toBe(49)
    expect([0, 1, 2, 3].map(centre)).toEqual([{ x: 25.5, y: 25.5 }, { x: 74.5, y: 25.5 }, { x: 25.5, y: 74.5 }, { x: 74.5, y: 74.5 }])
  })

  it('draws each cube 47.3% wide, so they never touch and fit inside the board', () => {
    expect(CUBE_WIDTH).toBe(47.3)
    expect(CUBE_WIDTH).toBeLessThan(PITCH)
    expect(centre(0).x - CUBE_WIDTH / 2).toBeGreaterThan(0)
    expect(centre(3).x + CUBE_WIDTH / 2).toBeLessThan(100)
  })
})

describe('the colour of each side', () => {
  it('paints the top, far, near, left and right sides, in that order', () => {
    expect(SIDES).toEqual(['u', 'f', 'n', 'l', 'r'])
    expect(sideColours(SOLVED)).toEqual({ u: 'var(--white)', f: 'var(--blue)', n: 'var(--green)', l: 'var(--orange)', r: 'var(--red)' })
  })

  it('follows the way up: rolled east, the left side comes on top', () => {
    const way = rolled(SOLVED, 'E')
    expect(sideColours(way)).toEqual({
      u: `var(--${COLOUR_NAME[way[0] as 'W']})`, f: `var(--${COLOUR_NAME[way[2] as 'W']})`, n: `var(--${COLOUR_NAME[way[3] as 'W']})`,
      l: `var(--${COLOUR_NAME[way[4] as 'W']})`, r: `var(--${COLOUR_NAME[way[5] as 'W']})`,
    })
    expect(sideColours(way).u).toBe('var(--orange)')
  })

  it('names every colour after a token in the stylesheet', () => {
    expect(COLOUR_NAME).toEqual({ W: 'white', Y: 'yellow', B: 'blue', G: 'green', O: 'orange', R: 'red' })
  })
})

describe('the slide over the edge', () => {
  it('slides the top right cube out to the right and in from the left on a roll of the top row right', () => {
    expect(slides(home(), 'r0+')).toEqual([
      { piece: 1, way: SOLVED, from: { x: 74.5, y: 25.5 }, to: { x: 123.5, y: 25.5 }, enter: { x: -23.5, y: 25.5 } },
    ])
  })

  it('slides the top left cube out to the left on a roll of the top row left', () => {
    expect(slides(home(), 'r0-')).toEqual([
      { piece: 0, way: SOLVED, from: { x: 25.5, y: 25.5 }, to: { x: -23.5, y: 25.5 }, enter: { x: 123.5, y: 25.5 } },
    ])
  })

  it('slides the bottom right cube out of the bottom on a roll of the right column down', () => {
    expect(slides(home(), 'c1+')).toEqual([
      { piece: 3, way: SOLVED, from: { x: 74.5, y: 74.5 }, to: { x: 74.5, y: 123.5 }, enter: { x: 74.5, y: -23.5 } },
    ])
  })

  it('finds the cube by where it is now and shows the copy the way up it was before the roll', () => {
    const b: Board = deepFreeze(firstGame())
    for (const id of MOVE_IDS as MoveId[]) {
      const got = slides(b, id)
      expect(got, id).toHaveLength(1)
      const [s] = got
      const out = MOVES[id].wrap[b.at[s.piece]]!
      expect(out, id).toBeDefined()
      const from = centre(b.at[s.piece]), to = centre(MOVES[id].to[b.at[s.piece]])
      expect(s, id).toEqual({
        piece: s.piece, way: b.rot[s.piece],
        from, to: { x: from.x + out[0] * PITCH, y: from.y + out[1] * PITCH }, enter: { x: to.x - out[0] * PITCH, y: to.y - out[1] * PITCH },
      })
      // the cube enters where it ends up, one pitch beyond the edge it comes in from
      expect(turned(b, id).at[s.piece]).toBe(MOVES[id].to[b.at[s.piece]])
    }
  })
})

describe('the module', () => {
  it('stays pure: no vue, no DOM, no storage', () => {
    expect(source).not.toMatch(/from 'vue'|flatcube|document|window|localStorage/)
  })
})
