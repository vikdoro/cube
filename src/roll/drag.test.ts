import { describe, expect, it } from 'vitest'
import source from './drag.ts?raw'
import { DEAD_ZONE, dragTo, startDrag, type Drag } from './drag'
import { home, turned, type Board, type MoveId } from './model'

const W = 400                  // the board's width in px: one cube's width (49%) is 196px
const freeze = <T extends object>(o: T): T => Object.freeze(o)

/** Moves the finger through `points` (offsets from the start), collecting the rolls made at each. */
function drag(b: Board, piece: number, points: [number, number][], width = W): { rolls: MoveId[][]; last: Drag } {
  let d = startDrag(piece, 100, 200)
  const rolls: MoveId[][] = []
  for (const [dx, dy] of points) {
    const r = dragTo(freeze(d), b, 100 + dx, 200 + dy, width)
    rolls.push(r.rolls)
    d = r.drag
  }
  return { rolls, last: d }
}

describe('starting a drag', () => {
  it('notes the cube and where the finger went down, with no line or rolls yet', () => {
    expect(startDrag(2, 100, 200)).toEqual({ piece: 2, x: 100, y: 200, line: null, done: 0 })
  })
})

describe('picking the line', () => {
  it('waits until the finger has gone 10px', () => {
    expect(DEAD_ZONE).toBe(10)
    const { rolls, last } = drag(home(), 0, [[6, 6], [0, 9], [-9, 0]])
    expect(rolls).toEqual([[], [], []])
    expect(last.line).toBeNull()
  })

  it('takes the row of the cube when the finger goes more across than down', () => {
    expect(drag(home(), 2, [[15, 4]]).last.line).toBe('r1')
    expect(drag(home(), 1, [[-15, 4]]).last.line).toBe('r0')
  })

  it('takes the column of the cube when it goes more down than across (or as much)', () => {
    expect(drag(home(), 1, [[4, 15]]).last.line).toBe('c1')
    expect(drag(home(), 2, [[3, -15]]).last.line).toBe('c0')
    expect(drag(home(), 0, [[10, 10]]).last.line).toBe('c0')
  })

  it('goes by the cell the cube is on now, not its number', () => {
    const b = turned(home(), 'r0+')   // cube 0 is top right
    expect(b.at[0]).toBe(1)
    expect(drag(b, 0, [[15, 0]]).last.line).toBe('r0')
    expect(drag(b, 0, [[0, 15]]).last.line).toBe('c1')
  })

  it('keeps the line it picked when the finger turns', () => {
    const { rolls, last } = drag(home(), 0, [[15, 0], [20, 400]])
    expect(last.line).toBe('r0')
    expect(rolls.flat()).toEqual([])
  })
})

describe('rolling as the finger goes', () => {
  it('rolls one place each time the finger has gone a cube further, to the nearest place', () => {
    const { rolls, last } = drag(home(), 2, [[15, 0], [97, 0], [99, 0], [290, 0], [300, 0]])
    expect(rolls).toEqual([[], [], ['r1+'], [], ['r1+']])
    expect(last.done).toBe(2)
  })

  it('rolls back if the finger comes back, and on the other way past the start', () => {
    const { rolls, last } = drag(home(), 2, [[300, 0], [50, 0], [-250, 0]])
    expect(rolls).toEqual([['r1+', 'r1+'], ['r1-', 'r1-'], ['r1-']])
    expect(last.done).toBe(-1)
  })

  it('makes every roll at once when the finger jumps several cubes in one move', () => {
    expect(drag(home(), 0, [[600, 0]]).rolls).toEqual([['r0+', 'r0+', 'r0+']])
    expect(drag(home(), 3, [[0, -400]]).rolls).toEqual([['c1-', 'c1-']])
  })

  it('rolls a column down for a drag down and up for a drag up', () => {
    expect(drag(home(), 1, [[0, 200]]).rolls).toEqual([['c1+']])
    expect(drag(home(), 1, [[0, -200]]).rolls).toEqual([['c1-']])
  })

  it('scales with the board: on a 200px board a cube is 98px', () => {
    expect(drag(home(), 0, [[90, 0]], 200).rolls).toEqual([['r0+']])
    expect(drag(home(), 0, [[90, 0]], 400).rolls).toEqual([[]])
  })

  it('makes no rolls on a board with no width', () => {
    expect(drag(home(), 0, [[500, 0]], 0).rolls).toEqual([[]])
  })

  it('leaves the drag it was given as it was and keeps the start', () => {
    const d = freeze(startDrag(0, 100, 200))
    const r = dragTo(d, home(), 400, 200, W)
    expect(d).toEqual({ piece: 0, x: 100, y: 200, line: null, done: 0 })
    expect(r.drag).toMatchObject({ piece: 0, x: 100, y: 200, line: 'r0' })
  })
})

describe('the module', () => {
  it('stays pure: no vue, no DOM, no storage', () => {
    expect(source).not.toMatch(/from 'vue'|flatcube|document|window|localStorage/)
  })
})
