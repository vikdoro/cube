import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import analyticsDoc from '../docs/analytics.md?raw'

/*
 * Usage events sent to Umami (docs/analytics.md): `track`, the buckets and the visit, which Tadaroll keeps. The 3×3's
 * drill, hint and scramble events went with the 3×3 (feature 5); Tadaroll's own come in feature 10. Umami is a spy on
 * globalThis.
 */

const umami = { track: vi.fn() }

/** The events sent so far, as [name, data]. */
const sent = () => umami.track.mock.calls.map(([name, data]) => [name, data])
const named = (name: string) => sent().filter(([n]) => n === name)

beforeEach(() => {
  vi.stubGlobal('umami', umami)
  umami.track.mockReset()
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

describe('rolls to solve (feature 10)', () => {
  it('buckets them as decided: 1-20, 21-50, 51-100, over 100', async () => {
    const { rollsBucket } = await import('./analytics')
    expect([0, 1, 20, 21, 50, 51, 100, 101, 5000].map(rollsBucket))
      .toEqual(['0', '1-20', '1-20', '21-50', '21-50', '51-100', '51-100', '101+', '101+'])
  })
})

describe('docs/analytics.md (feature 10)', () => {
  it('describes Tadaroll\'s events and none of the 3×3\'s', () => {
    for (const name of ['solved', 'scramble', 'hints', 'visit-end']) expect(analyticsDoc).toContain(`\`${name}\``)
    expect(analyticsDoc).not.toMatch(/drill-start|drill-done|drill-quit/)
  })
})

describe('track', () => {
  it('sends the event to Umami', async () => {
    const { track } = await import('./analytics')
    track('hints', { on: true })
    expect(sent()).toEqual([['hints', { on: true }]])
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
