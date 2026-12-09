import { describe, expect, it, vi } from 'vitest'
import source from './keys.ts?raw'
import { ARROWS, attachKeys, focusKind, keyAction, lineRoll, moved, type Arrow, type Key, type KeyAction, type KeyState, type KeyTarget } from './keys'
import { MOVE_IDS } from './model'

/*
 * The keyboard's pure part: what each key means in each state, and the listener (on a fake target, as there is no
 * DOM environment). Specs: docs/milestones/02-tadaroll/09-keyboard.md, docs/milestones/03-menu-and-plainer-hints/
 * 03-esc-for-the-menu.md (Esc for the menu; `?` means nothing).
 */

const key = (k: string, mods: Partial<Key> = {}): Key =>
  ({ key: k, shiftKey: false, metaKey: false, ctrlKey: false, altKey: false, repeat: false, ...mods })
const state = (s: Partial<KeyState> = {}): KeyState => ({ selected: 0, shown: true, menu: false, onButton: false, ...s })

describe('moving the outline', () => {
  it('goes one cell each way on the 2×2, wrapping round the edge as the board does', () => {
    // cells: 0 top left, 1 top right, 2 bottom left, 3 bottom right
    expect([0, 1, 2, 3].map(c => moved(c, 'ArrowRight'))).toEqual([1, 0, 3, 2])
    expect([0, 1, 2, 3].map(c => moved(c, 'ArrowLeft'))).toEqual([1, 0, 3, 2])
    expect([0, 1, 2, 3].map(c => moved(c, 'ArrowDown'))).toEqual([2, 3, 0, 1])
    expect([0, 1, 2, 3].map(c => moved(c, 'ArrowUp'))).toEqual([2, 3, 0, 1])
  })
})

describe('the roll Shift and an arrow make', () => {
  it('rolls the outlined cell\'s row left or right, and its column up or down', () => {
    const table: Record<Arrow, string[]> = {
      ArrowRight: ['r0+', 'r0+', 'r1+', 'r1+'],
      ArrowLeft: ['r0-', 'r0-', 'r1-', 'r1-'],
      ArrowDown: ['c0+', 'c1+', 'c0+', 'c1+'],
      ArrowUp: ['c0-', 'c1-', 'c0-', 'c1-'],
    }
    for (const a of ARROWS) expect([0, 1, 2, 3].map(c => lineRoll(c, a)), a).toEqual(table[a])
  })

  it('reaches all eight rolls', () => {
    const all = new Set([0, 1, 2, 3].flatMap(c => ARROWS.map(a => lineRoll(c, a))))
    expect([...all].sort()).toEqual([...MOVE_IDS].sort())
  })
})

describe('what a key means', () => {
  it('an arrow moves the outline', () => {
    expect(keyAction(key('ArrowRight'), state({ selected: 0 }))).toEqual({ type: 'select', cell: 1 })
    expect(keyAction(key('ArrowDown'), state({ selected: 1 }))).toEqual({ type: 'select', cell: 3 })
    expect(keyAction(key('ArrowLeft'), state({ selected: 0 }))).toEqual({ type: 'select', cell: 1 })
  })

  it('Shift and an arrow roll the outlined cell\'s row or column', () => {
    expect(keyAction(key('ArrowRight', { shiftKey: true }), state({ selected: 2 }))).toEqual({ type: 'roll', id: 'r1+' })
    expect(keyAction(key('ArrowUp', { shiftKey: true }), state({ selected: 1 }))).toEqual({ type: 'roll', id: 'c1-' })
  })

  it('while the outline is hidden, the first arrow (with or without Shift) only shows it where it was', () => {
    for (const a of ARROWS) {
      expect(keyAction(key(a), state({ selected: 3, shown: false })), a).toEqual({ type: 'select', cell: 3 })
      expect(keyAction(key(a, { shiftKey: true }), state({ selected: 3, shown: false })), a).toEqual({ type: 'select', cell: 3 })
    }
  })

  it('⌘Z and Ctrl+Z step back', () => {
    for (const k of ['z', 'Z']) {
      expect(keyAction(key(k, { metaKey: true }), state())).toEqual({ type: 'back' })
      expect(keyAction(key(k, { ctrlKey: true }), state())).toEqual({ type: 'back' })
    }
    // held down, it keeps stepping back
    expect(keyAction(key('z', { metaKey: true, repeat: true }), state())).toEqual({ type: 'back' })
    // whether or not the outline shows
    expect(keyAction(key('z', { metaKey: true }), state({ shown: false }))).toEqual({ type: 'back' })
  })

  it('Z alone, Shift+⌘Z (redo) and ⌥⌘Z do nothing', () => {
    expect(keyAction(key('z'), state())).toBeNull()
    expect(keyAction(key('Z', { metaKey: true, shiftKey: true }), state())).toBeNull()
    expect(keyAction(key('Z', { ctrlKey: true, shiftKey: true }), state())).toBeNull()
    expect(keyAction(key('z', { metaKey: true, altKey: true }), state())).toBeNull()
  })

  it('N makes the next hinted roll (useRoll decides whether there is one)', () => {
    expect(keyAction(key('n'), state())).toEqual({ type: 'next' })
    expect(keyAction(key('N', { shiftKey: true }), state({ shown: false }))).toEqual({ type: 'next' })
  })

  it('Enter scrambles (useRoll does nothing unless solved), but not when held down', () => {
    expect(keyAction(key('Enter'), state())).toEqual({ type: 'scramble' })
    expect(keyAction(key('Enter'), state({ shown: false }))).toEqual({ type: 'scramble' })
    expect(keyAction(key('Enter', { repeat: true }), state())).toBeNull()
  })

  it('Enter is left to a focused button, so it isn\'t pressed twice; the other keys still act', () => {
    const onButton = state({ onButton: true, selected: 0 })
    expect(keyAction(key('Enter'), onButton)).toBeNull()
    expect(keyAction(key('ArrowRight'), onButton)).toEqual({ type: 'select', cell: 1 })
    expect(keyAction(key('n'), onButton)).toEqual({ type: 'next' })
    expect(keyAction(key('z', { ctrlKey: true }), onButton)).toEqual({ type: 'back' })
    expect(keyAction(key('Escape'), onButton)).toEqual({ type: 'menu' })
  })

  it('Esc opens the menu and closes it, wherever focus is and whether or not the outline shows', () => {
    expect(keyAction(key('Escape'), state())).toEqual({ type: 'menu' })
    expect(keyAction(key('Escape'), state({ shown: false }))).toEqual({ type: 'menu' })
    expect(keyAction(key('Escape'), state({ menu: true }))).toEqual({ type: 'menu' })
    expect(keyAction(key('Escape'), state({ menu: true, onButton: true }))).toEqual({ type: 'menu' })
    // Shift is no modifier here, as for `?` before it
    expect(keyAction(key('Escape', { shiftKey: true }), state())).toEqual({ type: 'menu' })
  })

  it('Esc held down acts once: the repeats mean nothing, so the menu doesn\'t flicker', () => {
    expect(keyAction(key('Escape', { repeat: true }), state())).toBeNull()
    expect(keyAction(key('Escape', { repeat: true }), state({ menu: true }))).toBeNull()
  })

  it('? means nothing now, with or without Shift, the menu open or closed', () => {
    for (const s of [state(), state({ menu: true }), state({ onButton: true }), state({ shown: false })]) {
      expect(keyAction(key('?'), s), JSON.stringify(s)).toBeNull()
      expect(keyAction(key('?', { shiftKey: true }), s), JSON.stringify(s)).toBeNull()
    }
  })

  it('while the menu is open only Esc acts (it closes the menu)', () => {
    const open = state({ menu: true })
    expect(keyAction(key('Escape'), open)).toEqual({ type: 'menu' })
    const others = [key('ArrowRight'), key('ArrowRight', { shiftKey: true }), key('z', { metaKey: true }), key('z', { ctrlKey: true }),
      key('n'), key('N'), key('Enter'), key('?', { shiftKey: true }), key(' ')]
    for (const k of others) expect(keyAction(k, open), JSON.stringify(k)).toBeNull()
    expect(keyAction(key('ArrowDown'), state({ menu: true, shown: false }))).toBeNull()
  })

  it('Space and other keys mean nothing, so the browser keeps them', () => {
    for (const k of [' ', 'Tab', 'a', 'x', 'r', 'Backspace', '1', '?']) expect(keyAction(key(k), state()), k).toBeNull()
  })

  it('leaves the browser\'s own shortcuts alone: ⌘, Ctrl or ⌥ with anything but Z', () => {
    for (const mods of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      for (const k of ['ArrowRight', 'ArrowUp', 'n', 'Enter', 'Escape', 'r']) {
        expect(keyAction(key(k, mods), state()), `${JSON.stringify(mods)} ${k}`).toBeNull()
        expect(keyAction(key(k, { ...mods, shiftKey: true }), state()), `${JSON.stringify(mods)} shift ${k}`).toBeNull()
      }
      expect(keyAction(key('Escape', mods), state({ menu: true })), `${JSON.stringify(mods)} Escape, menu open`).toBeNull()
    }
  })
})

describe('what has focus', () => {
  it('a field being typed in', () => {
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) expect(focusKind({ tagName }), tagName).toBe('typing')
    expect(focusKind({ tagName: 'DIV', isContentEditable: true })).toBe('typing')
  })

  it('a button or link', () => {
    for (const tagName of ['BUTTON', 'A']) expect(focusKind({ tagName }), tagName).toBe('button')
  })

  it('neither: the page, the board, or no target at all', () => {
    for (const t of [{ tagName: 'BODY' }, { tagName: 'DIV' }, { tagName: 'DIALOG' }, null, undefined, {}]) expect(focusKind(t)).toBeNull()
  })
})

/** A fake event target that keeps its listeners, so a test can fire events at it. */
function fakeTarget() {
  const listeners = new Map<string, Set<(e: Event) => void>>()
  const target: KeyTarget = {
    addEventListener: (type: string, fn: EventListenerOrEventListenerObject | null) => {
      if (typeof fn === 'function') (listeners.get(type) ?? listeners.set(type, new Set()).get(type)!).add(fn)
    },
    removeEventListener: (type: string, fn: EventListenerOrEventListenerObject | null) => {
      if (typeof fn === 'function') listeners.get(type)?.delete(fn)
    },
  }
  const fire = (type: string, e: object) => { for (const fn of listeners.get(type) ?? []) fn(e as Event) }
  const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0)
  return { target, fire, count }
}
const keydown = (k: string, mods: Partial<Key> = {}, target: unknown = { tagName: 'BODY' }) =>
  ({ ...key(k, mods), target, preventDefault: vi.fn() })

describe('listening', () => {
  function setup(s: Partial<Omit<KeyState, 'onButton'>> = {}) {
    const t = fakeTarget()
    const actions: KeyAction[] = []
    const onPointer = vi.fn()
    const st = { selected: 0, shown: true, menu: false, ...s }
    const detach = attachKeys({ target: t.target, state: () => st, onAction: a => actions.push(a), onPointer })
    return { ...t, actions, onPointer, st, detach }
  }

  it('reports what each key means and keeps it from the browser (no scrolling, no browser undo)', () => {
    const { fire, actions } = setup()
    const events = [keydown('ArrowRight', { shiftKey: true }), keydown('z', { metaKey: true }), keydown('ArrowDown'), keydown('n'), keydown('Enter'), keydown('Escape')]
    for (const e of events) fire('keydown', e)
    expect(actions).toEqual([{ type: 'roll', id: 'r0+' }, { type: 'back' }, { type: 'select', cell: 2 }, { type: 'next' }, { type: 'scramble' }, { type: 'menu' }])
    for (const e of events) expect(e.preventDefault).toHaveBeenCalledOnce()
  })

  it('reads the state at each key, not once', () => {
    const { fire, actions, st } = setup()
    fire('keydown', keydown('ArrowRight'))
    st.selected = 1
    fire('keydown', keydown('ArrowRight'))
    st.menu = true
    fire('keydown', keydown('ArrowRight'))
    expect(actions).toEqual([{ type: 'select', cell: 1 }, { type: 'select', cell: 0 }])
  })

  it('leaves keys that mean nothing to the browser', () => {
    const { fire, actions } = setup({ menu: true })
    const e = keydown('ArrowRight'), q = keydown('?', { shiftKey: true }), held = keydown('Escape', { repeat: true })
    for (const ev of [e, q, held]) fire('keydown', ev)
    expect(actions).toEqual([])
    for (const ev of [e, q, held]) expect(ev.preventDefault).not.toHaveBeenCalled()
  })

  it('leaves Enter to a focused button, and every key to a field being typed in', () => {
    const { fire, actions } = setup()
    const enter = keydown('Enter', {}, { tagName: 'BUTTON' })
    fire('keydown', enter)
    expect(enter.preventDefault).not.toHaveBeenCalled()
    fire('keydown', keydown('n', {}, { tagName: 'BUTTON' }))
    for (const k of ['ArrowRight', 'n', 'Enter', 'Escape']) fire('keydown', keydown(k, {}, { tagName: 'INPUT' }))
    expect(actions).toEqual([{ type: 'next' }])
  })

  it('reports a touch or mouse press, so the outline can hide', () => {
    const { fire, onPointer, actions } = setup()
    fire('pointerdown', { target: { tagName: 'DIV' } })
    expect(onPointer).toHaveBeenCalledOnce()
    expect(actions).toEqual([])
  })

  it('stops listening when detached', () => {
    const { fire, actions, onPointer, detach, count } = setup()
    expect(count()).toBeGreaterThan(0)
    detach()
    expect(count()).toBe(0)
    fire('keydown', keydown('n'))
    fire('pointerdown', {})
    expect(actions).toEqual([])
    expect(onPointer).not.toHaveBeenCalled()
  })

  it('is pure: no Vue, and the document only as the default target', () => {
    expect(source).not.toMatch(/from 'vue'/)
    expect(source).not.toMatch(/window\./)
  })

  it('names the menu as what it is: no help action and no sheet left', () => {
    expect(source).not.toMatch(/\bhelp\b|\bsheet\b/i)
    expect(source).toMatch(/\{ type: 'menu' \}/)
    expect(source).toMatch(/\bmenu: boolean\b/)
  })
})
