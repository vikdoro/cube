import { describe, expect, it } from 'vitest'
import { createSkipGuard, keepsBrowserDefault, type SkipInput } from './openingSkip'

const down = (pointerId = 1): SkipInput => ({ type: 'pointerdown', pointerId })
const move = (pointerId = 1): SkipInput => ({ type: 'pointermove', pointerId })
const up = (pointerId = 1): SkipInput => ({ type: 'pointerup', pointerId })
const cancel = (pointerId = 1): SkipInput => ({ type: 'pointercancel', pointerId })
const click: SkipInput = { type: 'click' }
const keydown = (code: string, repeat = false): SkipInput => ({ type: 'keydown', code, repeat })
const keyup = (code: string): SkipInput => ({ type: 'keyup', code })

describe('while the opening plays', () => {
  it('a pointer going down skips it', () => {
    expect(createSkipGuard().handle(down(), true)).toBe('skip')
  })

  it('any key skips it, arrows and turn keys included', () => {
    for (const code of ['ArrowLeft', 'KeyS', 'Space', 'Enter', 'Tab', 'ShiftLeft', 'KeyZ']) {
      expect(createSkipGuard().handle(keydown(code), true)).toBe('skip')
    }
  })

  it('everything else is stopped without skipping', () => {
    for (const e of [move(), up(), cancel(), click, keyup('KeyA')]) {
      expect(createSkipGuard().handle(e, true)).toBe('swallow')
    }
  })
})

describe('the tap that skipped', () => {
  it('does nothing else: its moves, its up and its click are stopped once the board is live', () => {
    const g = createSkipGuard()
    expect(g.handle(down(7), true)).toBe('skip')
    expect(g.handle(move(7), false)).toBe('swallow')
    expect(g.handle(up(7), false)).toBe('swallow')
    expect(g.handle(click, false)).toBe('swallow')
    expect(g.idle).toBe(true)
  })

  it('stops only one click: the next tap goes through whole', () => {
    const g = createSkipGuard()
    g.handle(down(1), true)
    g.handle(up(1), false)
    g.handle(click, false)
    expect(g.handle(down(2), false)).toBe('pass')
    expect(g.handle(up(2), false)).toBe('pass')
    expect(g.handle(click, false)).toBe('pass')
  })

  it('owes no click when it ended as a drag that never clicked: the next tap clears it', () => {
    const g = createSkipGuard()
    g.handle(down(1), true)
    g.handle(up(1), false)
    expect(g.idle).toBe(false)
    expect(g.handle(down(2), false)).toBe('pass')
    expect(g.idle).toBe(true)
    expect(g.handle(up(2), false)).toBe('pass')
    expect(g.handle(click, false)).toBe('pass')
  })

  it('a key pressed in between also clears the owed click (Enter on a button clicks it)', () => {
    const g = createSkipGuard()
    g.handle(down(1), true)
    g.handle(up(1), false)
    expect(g.handle(keydown('Enter'), false)).toBe('pass')
    expect(g.handle(click, false)).toBe('pass')
    expect(g.idle).toBe(true)
  })

  it('owes no click after a cancelled pointer', () => {
    const g = createSkipGuard()
    g.handle(down(1), true)
    expect(g.handle(cancel(1), false)).toBe('swallow')
    expect(g.idle).toBe(true)
    expect(g.handle(click, false)).toBe('pass')
  })

  it('leaves other pointers alone: a second finger after the skip works', () => {
    const g = createSkipGuard()
    g.handle(down(1), true)
    expect(g.handle(down(2), false)).toBe('pass')
    expect(g.handle(move(2), false)).toBe('pass')
    expect(g.handle(up(2), false)).toBe('pass')
    expect(g.handle(move(1), false)).toBe('swallow')
    expect(g.handle(up(1), false)).toBe('swallow')
  })

  it('a pointer whose up was lost is let go when it goes down again', () => {
    const g = createSkipGuard()
    g.handle(down(1), true)
    expect(g.handle(down(1), false)).toBe('pass')
    expect(g.handle(move(1), false)).toBe('pass')
    expect(g.handle(up(1), false)).toBe('pass')
    expect(g.idle).toBe(true)
  })
})

describe('the key that skipped', () => {
  it('does nothing else: held down, its repeats are stopped, and so is its up', () => {
    const g = createSkipGuard()
    expect(g.handle(keydown('ArrowLeft'), true)).toBe('skip')
    expect(g.handle(keydown('ArrowLeft', true), false)).toBe('swallow')
    expect(g.handle(keydown('ArrowLeft', true), false)).toBe('swallow')
    expect(g.idle).toBe(false)
    expect(g.handle(keyup('ArrowLeft'), false)).toBe('swallow')
    expect(g.idle).toBe(true)
  })

  it('pressed again after it is up, it works', () => {
    const g = createSkipGuard()
    g.handle(keydown('KeyS'), true)
    g.handle(keyup('KeyS'), false)
    expect(g.handle(keydown('KeyS'), false)).toBe('pass')
    expect(g.handle(keyup('KeyS'), false)).toBe('pass')
  })

  it('a fresh press (not a repeat) means its up was lost: it goes through', () => {
    const g = createSkipGuard()
    g.handle(keydown('KeyS'), true)
    expect(g.handle(keydown('KeyS'), false)).toBe('pass')
    expect(g.handle(keyup('KeyS'), false)).toBe('pass')
    expect(g.idle).toBe(true)
  })

  it('leaves other keys alone', () => {
    const g = createSkipGuard()
    g.handle(keydown('ShiftLeft'), true)
    expect(g.handle(keydown('KeyD'), false)).toBe('pass')
    expect(g.handle(keyup('KeyD'), false)).toBe('pass')
    expect(g.handle(keyup('ShiftLeft'), false)).toBe('swallow')
  })

  it('a tap after a key skip goes through whole', () => {
    const g = createSkipGuard()
    g.handle(keydown('Space'), true)
    g.handle(keyup('Space'), false)
    expect(g.handle(down(), false)).toBe('pass')
    expect(g.handle(up(), false)).toBe('pass')
    expect(g.handle(click, false)).toBe('pass')
  })
})

describe('when the opening is not playing and nothing was skipped', () => {
  it('lets everything through and stays idle (a natural end, reduced motion)', () => {
    const g = createSkipGuard()
    for (const e of [down(), move(), up(), click, keydown('ArrowUp'), keydown('ArrowUp', true), keyup('ArrowUp'), cancel()]) {
      expect(g.handle(e, false)).toBe('pass')
    }
    expect(g.idle).toBe(true)
  })

  it('a key held from before the opening ended is not stopped (only a skipping one is)', () => {
    const g = createSkipGuard()
    g.handle(keyup('KeyA'), true)
    expect(g.handle(keydown('KeyA', true), false)).toBe('pass')
  })
})

describe('keepsBrowserDefault', () => {
  const k = (o: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) =>
    keepsBrowserDefault({ ctrlKey: false, metaKey: false, altKey: false, ...o })

  it('keeps browser shortcuts (Ctrl, ⌘ or Alt held) working', () => {
    expect(k({ ctrlKey: true })).toBe(true)
    expect(k({ metaKey: true })).toBe(true)
    expect(k({ altKey: true })).toBe(true)
  })

  it('stops a plain key (no scrolling, no focused button pressed)', () => {
    expect(k()).toBe(false)
  })
})
