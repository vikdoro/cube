import { describe, expect, it } from 'vitest'
import { OPENINGS } from '../opening'
import { chooseOpening, createOpening, useOpening } from './useOpening'

const FULL = OPENINGS.full.ms, SHORT = OPENINGS.short.ms

describe('the opening as it loads', () => {
  it('blocks input from the start, before it has begun to play', () => {
    const o = createOpening()
    expect(o.playing.value).toBe(true)
    expect(o.ms.value).toBe(0)
    expect(o.version.value).toBe('full')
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
    o.start('full', 1000)
    expect(o.ms.value).toBe(0)
    o.tick(1000 + 2500)
    expect(o.ms.value).toBe(2500)
    expect(o.playing.value).toBe(true)
  })

  it('keeps blocking input until the last moment, then lets it through', () => {
    const o = createOpening()
    o.start('full', 0)
    o.tick(FULL - 1)
    expect(o.playing.value).toBe(true)
    o.tick(FULL)
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
  })

  it('clamps to its end when a frame comes late (a hidden tab), and stays ended', () => {
    const o = createOpening()
    o.start('full', 0)
    o.tick(FULL + 5000)
    expect(o.ms.value).toBe(FULL)
    expect(o.playing.value).toBe(false)
    o.tick(FULL + 9000)
    expect(o.ms.value).toBe(FULL)
  })

  it('clamps a clock that runs backwards to 0', () => {
    const o = createOpening()
    o.start('full', 1000)
    o.tick(500)
    expect(o.ms.value).toBe(0)
  })

  it('gives the title its letters on the timeline', () => {
    const o = createOpening()
    o.start('full', 0)
    o.tick(OPENINGS.full.beats[1])
    expect(o.typed.value).toBe(2)
    o.tick(FULL)
    expect(o.typed.value).toBe(4)
  })

  it('plays the version it was started with', () => {
    const o = createOpening()
    o.start('short', 0)
    expect(o.version.value).toBe('short')
    expect(o.typed.value).toBe(OPENINGS.short.typed)
    o.tick(SHORT)
    expect(o.playing.value).toBe(false)
  })
})

describe('once per page load', () => {
  it('a second start does not restart it', () => {
    const o = createOpening()
    o.start('full', 0)
    o.tick(3000)
    o.start('short', 3000)
    expect(o.version.value).toBe('full')
    expect(o.ms.value).toBe(3000)
  })

  it('does not play again once ended', () => {
    const o = createOpening()
    o.start('full', 0)
    o.tick(FULL)
    o.start('full', FULL + 100)
    o.tick(FULL + 200)
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
  })
})

describe('finish', () => {
  it('jumps to the end and lets input through', () => {
    const o = createOpening()
    o.start('full', 0)
    o.tick(1000)
    o.finish()
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
    expect(o.typed.value).toBe(4)
  })

  it('before it starts, ends it without it ever playing', () => {
    const o = createOpening()
    o.finish()
    o.start('full', 0)
    expect(o.playing.value).toBe(false)
    expect(o.ms.value).toBe(FULL)
  })
})

describe('the title', () => {
  const text = (o: ReturnType<typeof createOpening>) => o.title.value.letters.map(l => l.char).join('') + o.title.value.word

  it('reads "Cube" from the start and types in on the clock', () => {
    const o = createOpening()
    expect(text(o)).toBe('Cube')
    o.start('full', 0)
    o.tick(OPENINGS.full.beats[1])
    expect(text(o)).toBe('Tacube')
    o.tick(FULL)
    expect(text(o)).toBe('Tadacube')
  })

  it('shows "Ta" at once in the short version, without typing it in', () => {
    const o = createOpening()
    o.start('short', 0)
    expect(text(o)).toBe('Tacube')
    expect(o.title.value.letters.every(l => !l.types)).toBe(true)
  })

  it('reads "Tadacube" at once when the opening is finished early (skip, reduced motion)', () => {
    const o = createOpening()
    o.start('full', 0)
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

// feature 4: see docs/milestones/01-opening/04-short-opening.md
describe('which opening plays', () => {
  it('the full one on a first visit, the short one once it has been seen', () => {
    expect(chooseOpening(false, false)).toBe('full')
    expect(chooseOpening(true, false)).toBe('short')
  })

  it('none with reduced motion, seen or not', () => {
    expect(chooseOpening(false, true)).toBeNull()
    expect(chooseOpening(true, true)).toBeNull()
  })

  it('starts on the chosen version', () => {
    expect(createOpening({ seen: false }).version.value).toBe('full')
    const later = createOpening({ seen: true })
    expect(later.version.value).toBe('short')
    expect(later.playing.value).toBe(true)
    expect(later.title.value.letters.map(l => l.char).join('') + later.title.value.word).toBe('Tacube')
  })

  it('with reduced motion is over from the start: input works and the title reads "Tadacube" at once', () => {
    for (const seen of [false, true]) {
      const o = createOpening({ seen, reducedMotion: true })
      expect(o.playing.value).toBe(false)
      expect(o.typed.value).toBe(4)
      expect(o.title.value.letters.map(l => l.char).join('') + o.title.value.word).toBe('Tadacube')
      o.start(o.version.value, 0)
      o.tick(100)
      expect(o.playing.value).toBe(false)
    }
  })
})

describe('remembering it was seen', () => {
  const counting = (setup: { seen?: boolean; reducedMotion?: boolean } = {}) => {
    let saves = 0
    const o = createOpening({ ...setup, markSeen: () => { saves++ } })
    return { o, saves: () => saves }
  }

  it('only once the opening ends, not while it plays (leaving halfway means the full one next time)', () => {
    const { o, saves } = counting()
    o.start('full', 0)
    o.tick(FULL - 1)
    expect(saves()).toBe(0)
    o.tick(FULL)
    expect(saves()).toBe(1)
  })

  it('once, however many frames come after the end', () => {
    const { o, saves } = counting()
    o.start('full', 0)
    o.tick(FULL)
    o.tick(FULL + 500)
    o.finish()
    o.start('full', FULL + 600)
    expect(saves()).toBe(1)
  })

  it('when it is finished early, which feature 5 uses for the skip', () => {
    const { o, saves } = counting()
    o.start('full', 0)
    o.tick(1000)
    o.finish()
    expect(saves()).toBe(1)
  })

  it('also when the short version ends (harmless, and keeps one rule)', () => {
    const { o, saves } = counting({ seen: true })
    o.start(o.version.value, 0)
    o.tick(SHORT)
    expect(saves()).toBe(1)
  })

  it('not with reduced motion, nor when finished before it began: nothing was seen', () => {
    const reduced = counting({ reducedMotion: true })
    reduced.o.finish()
    reduced.o.start('full', 0)
    reduced.o.tick(FULL)
    expect(reduced.saves()).toBe(0)
    const never = counting()
    never.o.finish()
    expect(never.saves()).toBe(0)
  })

  it('does not stop the opening ending when saving fails', () => {
    const o = createOpening({ markSeen: () => { throw new Error('blocked') } })
    o.start('full', 0)
    expect(() => o.tick(FULL)).not.toThrow()
    expect(o.playing.value).toBe(false)
  })
})
