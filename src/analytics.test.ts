import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import { SOLVED, type CubeState } from 'flatcube'
import { randomTurns } from './cube/drills'

/*
 * Usage events sent to Umami (docs/analytics.md). The board is faked so the composables load without the engine's Vue
 * components; Umami is a spy on globalThis. Modules are loaded fresh per test, since the composables keep app-wide state.
 */

const applied: (() => void)[] = []
const board = {
  state: shallowRef<CubeState>(SOLVED),
  busy: shallowRef(false),
  reset: vi.fn((_state: CubeState) => {}),
  setView: vi.fn(),
  turn: vi.fn(),
  showArrows: vi.fn(),
  onReset: vi.fn(),
  onTurnApplied: vi.fn((f: () => void) => { applied.push(f) }),
}
vi.mock('./board', () => ({ board }))

const umami = { track: vi.fn() }

/** The events sent so far, as [name, data]. */
const sent = () => umami.track.mock.calls.map(([name, data]) => [name, data])
const named = (name: string) => sent().filter(([n]) => n === name)

async function load() {
  vi.resetModules()
  applied.length = 0
  const analytics = await import('./analytics')
  const { usePractice } = await import('./composables/usePractice')
  const { usePlayer } = await import('./composables/usePlayer')
  umami.track.mockClear()
  return { analytics, practice: usePractice(), player: usePlayer() }
}

beforeEach(() => {
  vi.stubGlobal('umami', umami)
  umami.track.mockReset()
  board.reset.mockClear()
  board.state.value = SOLVED
})
afterEach(() => { vi.unstubAllGlobals() })

describe('buckets', () => {
  it('buckets turns', async () => {
    const { turnsBucket } = await import('./analytics')
    expect([0, 1, 10, 11, 50, 51, 200, 201, 5000].map(turnsBucket))
      .toEqual(['0', '1-10', '1-10', '11-50', '11-50', '51-200', '51-200', '201+', '201+'])
  })

  it('buckets time', async () => {
    const { timeBucket } = await import('./analytics')
    expect([0, 29_999, 30_000, 119_999, 120_000, 599_999, 600_000, 3_600_000].map(timeBucket))
      .toEqual(['<30s', '<30s', '30s-2m', '30s-2m', '2-10m', '2-10m', '10m+', '10m+'])
  })
})

describe('track', () => {
  it('sends the event to Umami', async () => {
    const { track } = await import('./analytics')
    track('hint', { drill: 'lily', level: 2 })
    expect(sent()).toEqual([['hint', { drill: 'lily', level: 2 }]])
  })

  it('drops the event when Umami is missing or fails', async () => {
    const { track } = await import('./analytics')
    vi.stubGlobal('umami', undefined)
    expect(() => track('scramble')).not.toThrow()
    vi.stubGlobal('umami', { track: () => { throw new Error('blocked') } })
    expect(() => track('scramble')).not.toThrow()
  })
})

describe('a visit', () => {
  it('sends its running totals each time the page is hidden', async () => {
    const { createVisit } = await import('./analytics')
    const visit = createVisit(0)
    for (let i = 0; i < 3; i++) visit.turn()
    visit.hidden(20_000)
    for (let i = 0; i < 10; i++) visit.turn()
    visit.shown(500_000) // hidden for a long while: none of it counts
    visit.hidden(520_000)
    expect(named('visit-end')).toEqual([
      ['visit-end', { turns: '1-10', time: '<30s' }],
      ['visit-end', { turns: '11-50', time: '30s-2m' }],
    ])
  })

  it('ignores a repeated hide or show', async () => {
    const { createVisit } = await import('./analytics')
    const visit = createVisit(0)
    visit.shown(100_000) // already visible since 0: the clock keeps running from 0
    visit.hidden(130_000)
    visit.hidden(900_000)
    expect(named('visit-end')).toEqual([['visit-end', { turns: '0', time: '2-10m' }]])
  })
})

describe('drill events', () => {
  it('sends a start for every new puzzle, not for a retry', async () => {
    const { practice } = await load()
    practice.start('lily', 2)
    practice.retry()
    practice.nextPuzzle()
    expect(named('drill-start')).toEqual([
      ['drill-start', { drill: 'lily', level: 2 }],
      ['drill-start', { drill: 'lily', level: 2 }],
    ])
  })

  it('sends a quit when an unfinished drill is replaced or stopped', async () => {
    const { practice } = await load()
    practice.start('undo', 3)
    practice.start('cross', 1)
    practice.startOver()
    expect(named('drill-quit')).toEqual([
      ['drill-quit', { drill: 'undo', level: 3, turns: '0' }],
      ['drill-quit', { drill: 'cross', level: 1, turns: '0' }],
    ])
  })

  it('sends no quit without a drill or after a done one', async () => {
    const { practice } = await load()
    practice.startOver()
    practice.start('undo', 1)
    applied.forEach(f => f()) // the board is solved: the drill is done
    practice.nextPuzzle()
    practice.retry()
    expect(named('drill-quit')).toEqual([])
  })

  it('sends done once, with the turns bucketed and the hints counted', async () => {
    const { practice, player } = await load()
    practice.start('undo', 2)
    practice.hint()
    for (const move of randomTurns(12)) player.playerTurn(move)
    applied.forEach(f => f())
    applied.forEach(f => f())
    expect(named('drill-done')).toEqual([['drill-done', { drill: 'undo', level: 2, turns: '11-50', hints: 1 }]])
  })

  it('sends a hint only when one is shown', async () => {
    const { practice } = await load()
    practice.hint() // no drill
    practice.start('undo', 1)
    board.busy.value = true
    practice.hint() // the cube is still turning
    board.busy.value = false
    practice.hint()
    expect(named('hint')).toEqual([['hint', { drill: 'undo', level: 1 }]])
  })
})

describe('the player', () => {
  it('counts turns towards the visit, but not undos', async () => {
    const { analytics, player } = await load()
    for (const move of randomTurns(10)) player.playerTurn(move)
    player.undo()
    analytics.visit.hidden(performance.now())
    expect(named('visit-end')).toEqual([['visit-end', { turns: '1-10', time: expect.any(String) }]])
  })

  it('sends a scramble and scrambles the cube', async () => {
    const { player } = await load()
    player.scramble()
    expect(named('scramble')).toEqual([['scramble', undefined]])
    expect(board.reset).toHaveBeenCalledTimes(1)
    expect(board.reset.mock.calls[0][0]).not.toEqual(SOLVED)
  })
})
