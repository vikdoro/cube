import { afterEach, describe, expect, it, vi } from 'vitest'
import { OPENING } from '../opening'
import * as player from './useOpening'
import { createOpening, useOpening } from './useOpening'

const FULL = OPENING.ms

describe('the opening as it loads', () => {
  it('blocks input from the start, before it has begun to play', () => {
    const o = createOpening()
    expect(o.playing.value).toBe(true)
    expect(o.ms.value).toBe(0)
    expect(o.typed.value).toBe(0)
  })

  it('ignores ticks before it starts', () => {
    const o = createOpening()
    o.tick(99999)
    expect(o.playing.value).toBe(true)
    expect(o.ms.value).toBe(0)
  })
})

describe('playing', () => {
  it('follows the clock from when it started', () => {
    const o = createOpening()
    o.start(1000)
    expect(o.ms.value).toBe(0)
    o.tick(1000 + 2500)
    expect(o.ms.value).toBe(2500)
    expect(o.playing.value).toBe(true)
  })

  it('keeps blocking input until the last moment, then lets it through', () => {
    const o = createOpening()
    o.start(0)
    o.tick(FULL - 1)
    expect(o.playing.value).toBe(true)
    o.tick(FULL)
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
  })

  it('clamps to its end when a frame comes late (a hidden tab), and stays ended', () => {
    const o = createOpening()
    o.start(0)
    o.tick(FULL + 5000)
    expect(o.ms.value).toBe(FULL)
    expect(o.playing.value).toBe(false)
    o.tick(FULL + 9000)
    expect(o.ms.value).toBe(FULL)
  })

  it('clamps a clock that runs backwards to 0', () => {
    const o = createOpening()
    o.start(1000)
    o.tick(500)
    expect(o.ms.value).toBe(0)
  })

  it('gives the title its letters on the timeline', () => {
    const o = createOpening()
    o.start(0)
    o.tick(OPENING.beats[1])
    expect(o.typed.value).toBe(2)
    o.tick(FULL)
    expect(o.typed.value).toBe(4)
  })
})

describe('once per page load', () => {
  it('a second start does not restart it', () => {
    const o = createOpening()
    o.start(0)
    o.tick(3000)
    o.start(3000)
    expect(o.ms.value).toBe(3000)
  })

  it('does not play again once ended', () => {
    const o = createOpening()
    o.start(0)
    o.tick(FULL)
    o.start(FULL + 100)
    o.tick(FULL + 200)
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
  })
})

describe('finish', () => {
  it('jumps to the end and lets input through', () => {
    const o = createOpening()
    o.start(0)
    o.tick(1000)
    o.finish()
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
    expect(o.typed.value).toBe(4)
  })

  it('before it starts, ends it without it ever playing', () => {
    const o = createOpening()
    o.finish()
    o.start(0)
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
  })
})

describe('the title', () => {
  const text = (o: ReturnType<typeof createOpening>) => o.title.value.letters.map(l => l.char).join('') + o.title.value.word

  it('reads "Cube" from the start and types in on the clock', () => {
    const o = createOpening()
    expect(text(o)).toBe('Cube')
    o.start(0)
    o.tick(OPENING.beats[1])
    expect(text(o)).toBe('Tacube')
    o.tick(FULL)
    expect(text(o)).toBe('Tadacube')
  })

  it('reads "Tadacube" at once when the opening is finished early (skip, reduced motion)', () => {
    const o = createOpening()
    o.start(0)
    o.tick(1000)
    o.finish()
    expect(text(o)).toBe('Tadacube')
    const never = createOpening()
    never.finish()
    expect(text(never)).toBe('Tadacube')
  })
})

describe('useOpening', () => {
  it('is one opening shared by the whole app', () => {
    expect(useOpening().playing).toBe(useOpening().playing)
    expect(useOpening().ms).toBe(useOpening().ms)
  })
})

// feature 4, changed by the finding of 2026-12-07: every load plays the full opening, nothing is remembered. See
// docs/milestones/01-opening/04-short-opening.md
describe('which opening plays', () => {
  const text = (o: ReturnType<typeof createOpening>) => o.title.value.letters.map(l => l.char).join('') + o.title.value.word

  it('the full one on every load: there is no version to choose', () => {
    expect(player).not.toHaveProperty('chooseOpening')
    expect(player.createOpening().start.length).toBe(1)
    expect(player.createOpening()).not.toHaveProperty('version')
  })

  it('the full one even when the old setup said it had been seen', () => {
    // a caller still passing the removed `seen` gets the full opening, from "Cube"
    const o = createOpening({ seen: true } as never)
    expect(o.playing.value).toBe(true)
    expect(text(o)).toBe('Cube')
    o.start(0)
    o.tick(FULL - 1)
    expect(o.playing.value).toBe(true)
    o.tick(FULL)
    expect(o.playing.value).toBe(false)
  })

  it('with reduced motion is over from the start: input works and the title reads "Tadacube" at once', () => {
    const o = createOpening({ reducedMotion: true })
    expect(o.playing.value).toBe(false)
    expect(o.typed.value).toBe(4)
    expect(text(o)).toBe('Tadacube')
    o.start(0)
    o.tick(100)
    expect(o.playing.value).toBe(false)
  })
})

describe('the app\'s opening at load', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  /** A localStorage holding the given items, which notes every write. */
  function storage(items: Record<string, string>) {
    const writes: string[] = []
    const store = {
      getItem: (k: string) => items[k] ?? null,
      setItem: (k: string) => { writes.push(k) },
      removeItem: (k: string) => { writes.push(k) },
    }
    return { store, writes }
  }

  it('plays the full opening even with an old "seen" flag stored, and leaves it alone', async () => {
    const { store, writes } = storage({ opening: '{"seen":true}' })
    vi.stubGlobal('localStorage', store)
    vi.resetModules()
    const { useOpening: fresh } = await import('./useOpening')
    const o = fresh()
    expect(o.playing.value).toBe(true)
    expect(o.title.value.letters).toHaveLength(0)
    expect(o.title.value.word).toBe('Cube')
    o.start(0)
    o.tick(OPENING.ms - 1)
    expect(o.playing.value).toBe(true)
    o.tick(OPENING.ms)
    expect(o.playing.value).toBe(false)
    expect(writes).toEqual([])
  })

  it('no longer reads or writes an opening flag in storage', async () => {
    const mod = await import('../storage')
    expect(mod).not.toHaveProperty('loadOpeningSeen')
    expect(mod).not.toHaveProperty('saveOpeningSeen')
  })
})
