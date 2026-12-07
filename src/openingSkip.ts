/*
 * Skipping the opening: the first tap, click or key during it ends it at once, and that same input does nothing else,
 * not when it lands and not as it finishes (the pointer's up and its click, the key's repeats and its up), even though
 * by then the board and buttons are live. Pure: the component feeds it trimmed-down events and acts on the verdict.
 * See docs/milestones/01-opening/05-tap-to-skip.md.
 */

/** The parts of a DOM event the guard looks at. */
export type SkipInput =
  | { type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel'; pointerId: number }
  | { type: 'click' }
  | { type: 'keydown'; code: string; repeat: boolean }
  | { type: 'keyup'; code: string }

/** 'skip': end the opening and stop the event; 'swallow': stop the event; 'pass': let it through untouched. */
export type SkipVerdict = 'skip' | 'swallow' | 'pass'

export interface SkipGuard {
  /** What to do with `e`, given whether the opening is playing as it arrives. */
  handle: (e: SkipInput, playing: boolean) => SkipVerdict
  /** True when nothing from a skip is still pending (no pointer or key held, no click owed). */
  readonly idle: boolean
}

export function createSkipGuard(): SkipGuard {
  // what the skip left behind: the pointer and key that did it (until their up) and the click that follows the up
  const pointers = new Set<number>()
  const keys = new Set<string>()
  let clickOwed = false

  function handle(e: SkipInput, playing: boolean): SkipVerdict {
    if (playing) {
      if (e.type === 'pointerdown') { pointers.add(e.pointerId); return 'skip' }
      if (e.type === 'keydown') { keys.add(e.code); return 'skip' }
      return 'swallow'
    }
    switch (e.type) {
      case 'pointerdown': // any new input ends the wait for the old click, so a drag that never clicked eats nothing
        clickOwed = false
        pointers.delete(e.pointerId) // its up was lost
        return 'pass'
      case 'pointermove':
        return pointers.has(e.pointerId) ? 'swallow' : 'pass'
      case 'pointerup':
        if (!pointers.delete(e.pointerId)) return 'pass'
        clickOwed = true
        return 'swallow'
      case 'pointercancel': // a cancelled gesture never clicks
        return pointers.delete(e.pointerId) ? 'swallow' : 'pass'
      case 'click':
        if (!clickOwed) return 'pass'
        clickOwed = false
        return 'swallow'
      case 'keydown':
        clickOwed = false
        if (!keys.has(e.code)) return 'pass'
        if (e.repeat) return 'swallow'
        keys.delete(e.code) // a fresh press: its up was lost
        return 'pass'
      case 'keyup':
        return keys.delete(e.code) ? 'swallow' : 'pass'
    }
  }

  return {
    handle,
    get idle() { return !pointers.size && !keys.size && !clickOwed },
  }
}

/** Whether a stopped key keeps its browser default: a combination with Ctrl, ⌘ or Alt (reload, zoom, tab switch). */
export function keepsBrowserDefault(e: { ctrlKey: boolean; metaKey: boolean; altKey: boolean }): boolean {
  return e.ctrlKey || e.metaKey || e.altKey
}
