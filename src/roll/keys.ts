/*
 * The keyboard, pure: what a key press means (`keyAction`), where the outline goes (`moved`), which roll Shift and an
 * arrow make (`lineRoll`), and the listener that reports it (`attachKeys`, given the target so tests can pass a fake).
 * Spec: docs/milestones/02-tadaroll/09-keyboard.md, docs/milestones/03-menu-and-plainer-hints/03-esc-for-the-menu.md.
 */
import { SIZE, type MoveId } from './model'

export type Arrow = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'
export const ARROWS: readonly Arrow[] = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

export type KeyAction =
  | { type: 'select'; cell: number }   // show the outline on this cell (moving it, or just showing it where it was)
  | { type: 'roll'; id: MoveId }
  | { type: 'back' }
  | { type: 'next' }
  | { type: 'scramble' }
  | { type: 'menu' }                   // open the menu, or close it if open

export type Key = Pick<KeyboardEvent, 'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'altKey' | 'repeat'>

export interface KeyState {
  selected: number     // the outlined cell, 0-3
  shown: boolean       // whether the outline shows
  menu: boolean        // whether the menu is open
  onButton: boolean    // whether a button (or link) has focus, so Enter is its own
}

const wrap = (n: number) => (n + SIZE) % SIZE

/** The cell an arrow moves the outline to, wrapping round the edge: the board wraps too, and on a 2×2 a wrap means
 *  every press visibly moves it. */
export function moved(cell: number, arrow: Arrow): number {
  const row = Math.floor(cell / SIZE), col = cell % SIZE
  switch (arrow) {
    case 'ArrowLeft': return row * SIZE + wrap(col - 1)
    case 'ArrowRight': return row * SIZE + wrap(col + 1)
    case 'ArrowUp': return wrap(row - 1) * SIZE + col
    case 'ArrowDown': return wrap(row + 1) * SIZE + col
  }
}

/** The roll Shift and an arrow make: the outlined cell's row (left, right) or column (up, down). */
export function lineRoll(cell: number, arrow: Arrow): MoveId {
  const fwd = arrow === 'ArrowRight' || arrow === 'ArrowDown'
  const line = arrow === 'ArrowLeft' || arrow === 'ArrowRight' ? `r${Math.floor(cell / SIZE)}` : `c${cell % SIZE}`
  return `${line}${fwd ? '+' : '-'}` as MoveId
}

const isArrow = (k: string): k is Arrow => (ARROWS as readonly string[]).includes(k)

/** What a key press means, or null if it means nothing (the browser then keeps it). */
export function keyAction(e: Key, s: KeyState): KeyAction | null {
  // ⌘Z / Ctrl+Z comes before the "any modifier means no" rule; Shift (redo) and ⌥ don't count
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && (e.key === 'z' || e.key === 'Z')) return s.menu ? null : { type: 'back' }
  if (e.metaKey || e.ctrlKey || e.altKey) return null
  // Esc, the usual menu key in games, opens and closes it; a held one repeats, which would flicker the menu
  if (e.key === 'Escape') return e.repeat ? null : { type: 'menu' }
  if (s.menu) return null
  if (isArrow(e.key)) {
    // a hidden outline only shows where it was, so a row or column is never rolled unseen
    if (!s.shown) return { type: 'select', cell: s.selected }
    return e.shiftKey ? { type: 'roll', id: lineRoll(s.selected, e.key) } : { type: 'select', cell: moved(s.selected, e.key) }
  }
  if (e.key === 'n' || e.key === 'N') return { type: 'next' }
  // a focused button takes Enter itself, so it is never pressed twice
  if (e.key === 'Enter') return e.repeat || s.onButton ? null : { type: 'scramble' }
  return null
}

export type Focus = 'typing' | 'button' | null

/** What has focus, from the event's target: a field being typed in, a button or link, or neither. */
export function focusKind(target: unknown): Focus {
  const t = target as { tagName?: string; isContentEditable?: boolean } | null | undefined
  if (!t) return null
  if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable) return 'typing'
  return t.tagName === 'BUTTON' || t.tagName === 'A' ? 'button' : null
}

export type KeyTarget = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>

export interface KeysOptions {
  /** Where to listen; the document by default. */
  target?: KeyTarget
  state: () => Omit<KeyState, 'onButton'>
  onAction: (a: KeyAction) => void
  /** A touch or mouse press anywhere: the outline hides. */
  onPointer?: () => void
}

/** Listens for keys (and presses) and reports what they mean; returns the function that stops listening. */
export function attachKeys({ target = document, state, onAction, onPointer }: KeysOptions): () => void {
  const onKey = (ev: Event) => {
    const e = ev as KeyboardEvent, focus = focusKind(e.target)
    if (focus === 'typing') return
    const action = keyAction(e, { ...state(), onButton: focus === 'button' })
    if (!action) return
    e.preventDefault()
    onAction(action)
  }
  const onDown = () => onPointer?.()
  target.addEventListener('keydown', onKey)
  target.addEventListener('pointerdown', onDown)
  return () => {
    target.removeEventListener('keydown', onKey)
    target.removeEventListener('pointerdown', onDown)
  }
}
