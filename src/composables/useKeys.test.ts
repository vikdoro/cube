import { afterEach, describe, expect, it, vi } from 'vitest'
import { isReadonly, isRef, ref } from 'vue'
import { nextRoll } from '../roll/hints'
import type { KeyTarget } from '../roll/keys'
import { firstGame, newGame, roll, solved, type Game } from '../roll/model'
import { ROLL_KEY, VERSION } from '../roll/save'
import source from './useKeys.ts?raw'
import { createKeys } from './useKeys'
import { createRoll } from './useRoll'

// Hints are off for now (`HINTS_ENABLED` in src/flags.ts, 2026-12-10); the keys are tested with it on, as N's code stays
const flags = vi.hoisted(() => ({ HINTS_ENABLED: true }))
vi.mock('../flags', () => flags)

/*
 * The keyboard on screen, end to end on a real game (`createRoll` over a fake localStorage) and a fake event target,
 * as there is no DOM environment. What each key means is `src/roll/keys.test.ts`; here, what it does.
 * Specs: docs/milestones/02-tadaroll/09-keyboard.md, docs/milestones/03-menu-and-plainer-hints/03-esc-for-the-menu.md.
 */

afterEach(() => { vi.unstubAllGlobals(); flags.HINTS_ENABLED = true })

const plain = (g: Game): Game => ({ at: [...g.at], rot: [...g.rot], hist: [...g.hist], won: g.won })
const solvedGame = (): Game => roll(newGame(['c1+']), 'c1-')

function setup(game: Game = firstGame(), hints = false) {
  const items: Record<string, string> = { [ROLL_KEY]: JSON.stringify({ v: VERSION, game, hints }) }
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (k in items ? items[k] : null),
    setItem: (k: string, v: string) => { items[k] = String(v) },
    removeItem: (k: string) => { delete items[k] },
  })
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
  const press = (k: string, mods: Partial<KeyboardEvent> = {}, on: unknown = { tagName: 'BODY' }) => {
    const e = { key: k, shiftKey: false, metaKey: false, ctrlKey: false, altKey: false, repeat: false, ...mods, target: on, preventDefault: vi.fn() }
    fire('keydown', e)
    return e
  }
  const player = createRoll()
  const menu = ref(false)
  const keys = createKeys(player, menu)
  const detach = keys.attach(target)
  return { player, menu, keys, press, fire, detach, listeners }
}

describe('the outline', () => {
  it('is hidden at first, and handed out read-only', () => {
    const { keys } = setup()
    expect(isRef(keys.selected)).toBe(true)
    expect(isReadonly(keys.selected)).toBe(true)
    expect(keys.selected.value).toBeNull()
  })

  it('shows on the top-left cube at the first arrow, which moves nothing; the next arrows move it, wrapping', () => {
    const { keys, press, player } = setup()
    const before = player.game.value
    press('ArrowRight')
    expect(keys.selected.value).toBe(0)
    press('ArrowRight')
    expect(keys.selected.value).toBe(1)
    press('ArrowDown')
    expect(keys.selected.value).toBe(3)
    press('ArrowRight')
    expect(keys.selected.value).toBe(2)
    expect(player.game.value).toBe(before)
  })

  it('a first Shift and arrow only shows it too: no roll on a row you can\'t see marked', () => {
    const { keys, press, player } = setup()
    const before = player.game.value
    press('ArrowRight', { shiftKey: true })
    expect(keys.selected.value).toBe(0)
    expect(player.game.value).toBe(before)
  })

  it('hides on a touch or click, and comes back on the same cube at the next arrow', () => {
    const { keys, press, fire } = setup()
    press('ArrowDown')
    press('ArrowDown')
    expect(keys.selected.value).toBe(2)
    fire('pointerdown', { target: { tagName: 'DIV' } })
    expect(keys.selected.value).toBeNull()
    press('ArrowRight')
    expect(keys.selected.value).toBe(2)
  })

  it('does not show for the other keys', () => {
    const { keys, press } = setup(firstGame(), true)
    press('n')
    press('z', { metaKey: true })
    press('Enter')
    press('Escape')
    press('Escape')
    expect(keys.selected.value).toBeNull()
  })
})

describe('the keys', () => {
  it('Shift and an arrow roll the outlined cube\'s row or column, as a drag would; the outline stays on its cell', () => {
    const { keys, press, player } = setup()
    press('ArrowDown')            // shows it on cell 0
    press('ArrowDown')            // cell 2
    press('ArrowRight', { shiftKey: true })
    expect(plain(player.game.value)).toEqual(roll(firstGame(), 'r1+'))
    expect(keys.selected.value).toBe(2)
    press('ArrowUp', { shiftKey: true })
    expect(plain(player.game.value)).toEqual(roll(roll(firstGame(), 'r1+'), 'c0-'))
    expect(keys.selected.value).toBe(2)
    expect(player.slides.value.length).toBeGreaterThan(0)
  })

  it('⌘Z and Ctrl+Z step back, one roll each, and keep it from the browser', () => {
    const { press, player } = setup()
    player.roll('r0+')
    player.roll('c1-')
    const e = press('z', { metaKey: true })
    expect(plain(player.game.value)).toEqual(roll(firstGame(), 'r0+'))
    expect(e.preventDefault).toHaveBeenCalled()
    press('z', { ctrlKey: true })
    expect(plain(player.game.value)).toEqual(firstGame())
  })

  it('stepping back past the scramble does nothing', () => {
    const { press, player } = setup()
    player.roll('r0+')
    press('z', { metaKey: true })
    const at = player.game.value
    press('z', { metaKey: true })
    press('z', { ctrlKey: true })
    expect(player.game.value).toBe(at)
    expect(plain(at)).toEqual(firstGame())
  })

  it('nor past a new scramble', () => {
    const { press, player } = setup(solvedGame())
    press('Enter')
    const dealt = player.game.value
    expect(solved(dealt)).toBe(false)
    press('z', { metaKey: true })
    expect(player.game.value).toBe(dealt)
  })

  it('N makes the hinted roll', () => {
    const { press, player } = setup(firstGame(), true)
    const id = nextRoll(player.hint.value)!
    press('n')
    expect(plain(player.game.value)).toEqual(roll(firstGame(), id))
  })

  it('N does nothing with Hints off, or once solved', () => {
    for (const [game, hints] of [[firstGame(), false], [solvedGame(), true]] as const) {
      const { press, player } = setup(game, hints)
      const before = player.game.value
      press('n')
      expect(player.game.value).toBe(before)
    }
  })

  it('N does nothing while hints are off for now, even with Hints saved on (2026-12-10)', () => {
    flags.HINTS_ENABLED = false
    const { press, player } = setup(firstGame(), true)
    const before = player.game.value
    press('n')
    expect(player.game.value).toBe(before)
  })

  it('Enter scrambles once solved, and does nothing before', () => {
    const notYet = setup()
    const before = notYet.player.game.value
    notYet.press('Enter')
    expect(notYet.player.game.value).toBe(before)

    const done = setup(solvedGame())
    done.press('Enter')
    expect(solved(done.player.game.value)).toBe(false)
    expect(done.player.game.value.hist).toEqual([])
  })

  it('Enter on a focused button is the button\'s alone: no scramble as well', () => {
    const { press, player } = setup(solvedGame())
    const before = player.game.value
    const e = press('Enter', {}, { tagName: 'BUTTON' })
    expect(player.game.value).toBe(before)
    expect(e.preventDefault).not.toHaveBeenCalled()
  })

  it('Esc opens the menu, and closes it again, kept from the browser', () => {
    const { press, menu } = setup()
    const e = press('Escape')
    expect(menu.value).toBe(true)
    expect(e.preventDefault).toHaveBeenCalledOnce()
    press('Escape')
    expect(menu.value).toBe(false)
  })

  it('Esc works wherever focus is: the page, the menu button, the Hints switch', () => {
    const { press, menu } = setup()
    press('Escape', {}, { tagName: 'BUTTON' })     // the menu button
    expect(menu.value).toBe(true)
    press('Escape', {}, { tagName: 'BUTTON' })     // the Hints switch, inside the menu
    expect(menu.value).toBe(false)
    press('Escape', {}, { tagName: 'DIV' })
    expect(menu.value).toBe(true)
  })

  it('Esc held down opens the menu once and leaves it open: the repeats do nothing', () => {
    const { press, menu } = setup()
    press('Escape')
    for (let i = 0; i < 5; i++) expect(press('Escape', { repeat: true }).preventDefault).not.toHaveBeenCalled()
    expect(menu.value).toBe(true)
  })

  it('Esc with ⌘, Ctrl or ⌥ is left to the browser', () => {
    const { press, menu } = setup()
    for (const mods of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      expect(press('Escape', mods).preventDefault).not.toHaveBeenCalled()
      expect(menu.value).toBe(false)
    }
  })

  it('? does nothing, the menu open or closed', () => {
    const { press, menu } = setup()
    expect(press('?', { shiftKey: true }).preventDefault).not.toHaveBeenCalled()
    press('?')
    expect(menu.value).toBe(false)
    menu.value = true
    press('?', { shiftKey: true })
    expect(menu.value).toBe(true)
  })

  it('none act while the menu is open, except Esc, which closes it', () => {
    const { press, menu, player, keys } = setup(solvedGame(), true)
    player.roll('r0+')            // off the solved board: a hint to follow, a roll to take back
    menu.value = true
    const before = player.game.value
    press('ArrowRight')
    press('ArrowRight', { shiftKey: true })
    press('z', { metaKey: true })
    press('z', { ctrlKey: true })
    press('n')
    press('Enter')
    press('?', { shiftKey: true })
    expect(player.game.value).toBe(before)
    expect(keys.selected.value).toBeNull()
    expect(menu.value).toBe(true)
    press('Escape')
    expect(menu.value).toBe(false)
  })

  it('takes the menu\'s ref by that name: no help or sheet left', () => {
    expect(source).toMatch(/createKeys\([^)]*\bmenu: Ref<boolean>\)/)
    expect(source).not.toMatch(/\bhelp\b|\bsheet\b/i)
  })

  it('stops when detached', () => {
    const { press, player, detach, listeners } = setup()
    detach()
    expect([...listeners.values()].every(s => s.size === 0)).toBe(true)
    player.roll('r0+')
    const at = player.game.value
    press('z', { metaKey: true })
    expect(player.game.value).toBe(at)
  })
})
