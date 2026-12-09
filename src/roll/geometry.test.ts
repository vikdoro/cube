import { describe, expect, it } from 'vitest'
import source from './geometry.ts?raw'
import { arrowPath, centre, COLOUR_NAME, CUBE_WIDTH, frameBox, PITCH, selBox, sideColours, SIDES, slides } from './geometry'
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

describe('the hint on the board (feature 8)', () => {
  // the prototype's guideSVG, worked out by hand for this board's cells (centres 25.5 and 74.5)
  const ARROWS: Record<MoveId, string> = {
    'r0+': 'M30 25.5L70 25.5M64 20.5L70 25.5L64 30.5', 'r0-': 'M70 25.5L30 25.5M36 20.5L30 25.5L36 30.5',
    'r1+': 'M30 74.5L70 74.5M64 69.5L70 74.5L64 79.5', 'r1-': 'M70 74.5L30 74.5M36 69.5L30 74.5L36 79.5',
    'c0+': 'M25.5 30L25.5 70M20.5 64L25.5 70L30.5 64', 'c0-': 'M25.5 70L25.5 30M20.5 36L25.5 30L30.5 36',
    'c1+': 'M74.5 30L74.5 70M69.5 64L74.5 70L79.5 64', 'c1-': 'M74.5 70L74.5 30M69.5 36L74.5 30L79.5 36',
  }

  it('draws the arrow along the middle of the row or column, its head at the end the roll goes to', () => {
    for (const id of MOVE_IDS) expect(arrowPath(id), id).toBe(ARROWS[id])
  })

  it('puts the frame right over the cube on a cell, the cube\'s size, its corners 12% round', () => {
    for (const cell of [0, 1, 2, 3]) {
      const box = frameBox(cell), { x, y } = centre(cell)
      expect(box.x, `cell ${cell}`).toBeCloseTo(x - CUBE_WIDTH / 2, 6)
      expect(box.y, `cell ${cell}`).toBeCloseTo(y - CUBE_WIDTH / 2, 6)
      expect(box.size).toBeCloseTo(CUBE_WIDTH, 6)
      expect(box.r).toBeCloseTo(CUBE_WIDTH * 0.12, 6)
    }
  })
})

describe('the keyboard\'s outline (feature 9)', () => {
  it('sits round the cube, 0.6 outside its edge, with the frame\'s rounding grown to match', () => {
    for (const cell of [0, 1, 2, 3]) {
      const box = selBox(cell), frame = frameBox(cell), { x, y } = centre(cell)
      expect(box.size).toBeCloseTo(CUBE_WIDTH + 1.2, 3)
      expect(box.x + box.size / 2).toBeCloseTo(x, 3)
      expect(box.y + box.size / 2).toBeCloseTo(y, 3)
      expect(box.x).toBeCloseTo(frame.x - 0.6, 3)
      expect(box.r).toBeCloseTo(frame.r + 0.6, 3)
    }
  })

  it('drawn 0.8 wide, it stays on the board and clear of the hint\'s frame (1.4 wide) on the next cube', () => {
    const half = 0.4, gap = PITCH - CUBE_WIDTH
    for (const cell of [0, 1, 2, 3]) {
      const box = selBox(cell)
      expect(box.x - half).toBeGreaterThan(0)
      expect(box.y - half).toBeGreaterThan(0)
      expect(box.x + box.size + half).toBeLessThan(100)
      expect(box.y + box.size + half).toBeLessThan(100)
    }
    // how far outside the cube the outline reaches, against where the next cube's frame starts
    expect(0.6 + half).toBeLessThanOrEqual(gap - 0.7 + 1e-9)
  })
})

describe('the module', () => {
  it('stays pure: no vue, no DOM, no storage', () => {
    expect(source).not.toMatch(/from 'vue'|flatcube|document|window|localStorage/)
  })
})
