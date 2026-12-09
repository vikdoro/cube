import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './HintProgress.vue?raw'
import type { Progress } from '../roll/hints'
import { hintRoll, hintStage, rollArrow, STAGE_NAMES } from '../text'
import HintProgress from './HintProgress.vue'

/*
 * The hint's progress rendered to a string (there is no DOM test environment): a dot per stage (the current one
 * long), the stage's name, and a box per roll with its arrow. It draws the `progress()` it is given; when it shows is
 * `App.test.ts`. Spec: docs/milestones/02-tadaroll/08-hints-on-the-board.md.
 */

const render = (progress: Progress) => renderToString(createSSRApp({ render: () => h(HintProgress, { progress }) }))

const HALF: Progress = { stage: 1, stages: 4, kind: 'half', rolls: ['r0+', 'c0+', 'r0+', 'c0-', 'r0-', 'c0-'], done: 2, back: false }
const WHITE: Progress = { stage: 0, stages: 2, kind: 'white', rolls: ['c1-', 'r0+', 'r1-'], done: 0, back: false }

/** The opening tag of the first div whose class is exactly `cls`. Literal regexes only (Semgrep flags a regex built
 *  from a variable), so the class is compared as a string. */
const tagOf = (html: string, cls: string) =>
  [...html.matchAll(/<div[^>]*class="([^"]*)"[^>]*>/g)].find(m => m[1] === cls)?.[0] ?? ''
/** The classes of each child tag (`i` or `span`) inside the element with this class, in order ('' for none). */
function kids(html: string, cls: string, tag: string) {
  const open = tagOf(html, cls)
  if (!open) return null
  const rest = html.slice(html.indexOf(open) + open.length)
  const body = rest.slice(0, rest.indexOf('</div>'))
  return [...body.matchAll(/<(\w+)(?: class="([^"]*)")?[^>]*>([^<]*)<\/\1>/g)].filter(m => m[1] === tag).map(m => ({ cls: m[2] ?? '', text: m[3] }))
}

describe('the hint\'s progress', () => {
  it('is one block: the dots, the name, then the boxes', async () => {
    const html = await render(HALF)
    expect(html).toMatch(/^<div[^>]*class="quiet"[^>]*><div[^>]*class="pips"[\s\S]*<div[^>]*class="label"[\s\S]*<div[^>]*class="segs"/)
  })

  it('has a dot per stage: the ones before done, the current one long', async () => {
    const html = await render(HALF)
    expect(kids(html, 'pips', 'i')?.map(k => k.cls)).toEqual(['done', 'now', '', ''])
    expect(kids(await render(WHITE), 'pips', 'i')?.map(k => k.cls)).toEqual(['now', ''])
  })

  it('reads the stage out, as one picture, for a screen reader', async () => {
    const tag = tagOf(await render(HALF), 'pips')
    expect(tag).toContain('role="img"')
    expect(tag).toContain(`aria-label="${hintStage(2, 4)}"`)
  })

  it('names the stage in plain words from the text module', async () => {
    const label = (html: string) => html.match(/<div[^>]*class="label"[^>]*>([^<]*)<\/div>/)?.[1].trim()
    expect(label(await render(HALF))).toBe(STAGE_NAMES.half)
    expect(label(await render(WHITE))).toBe(STAGE_NAMES.white)
    expect(label(await render({ ...HALF, kind: 'quarter', rolls: HALF.rolls.slice(0, 5) }))).toBe(STAGE_NAMES.quarter)
    expect(source).toContain('STAGE_NAMES')
  })

  it('has a box per roll with its arrow: done ones, the current one, the rest', async () => {
    const segs = kids(await render(HALF), 'segs', 'span')
    expect(segs?.map(k => k.cls)).toEqual(['done', 'done', 'now', '', '', ''])
    expect(segs?.map(k => k.text)).toEqual(HALF.rolls.map(rollArrow))
    expect(kids(await render(WHITE), 'segs', 'span')?.map(k => k.cls)).toEqual(['now', '', ''])
  })

  it('marks the current box `undo` (orange) while a take-back is next', async () => {
    const segs = kids(await render({ ...HALF, back: true }), 'segs', 'span')
    expect(segs?.map(k => k.cls)).toEqual(['done', 'done', 'undo', '', '', ''])
  })

  it('reads the rolls out, as one picture, for a screen reader', async () => {
    const tag = tagOf(await render(HALF), 'segs')
    expect(tag).toContain('role="img"')
    expect(tag).toContain(`aria-label="${hintRoll(3, 6)}"`)
  })

  it('has the prototype\'s look', () => {
    expect(source).toMatch(/\.quiet\s*\{[^}]*display:\s*grid[^}]*gap:\s*10px[^}]*justify-items:\s*center/)
    expect(source).toMatch(/\.pips i\s*\{[^}]*width:\s*8px[^}]*height:\s*8px[^}]*border-radius:\s*4px[^}]*background:\s*var\(--fill-press\)/)
    expect(source).toMatch(/\.pips i\.done\s*\{[^}]*background:\s*rgba\(10,\s*132,\s*255,\s*0?\.45\)/)
    expect(source).toMatch(/\.pips i\.now\s*\{[^}]*width:\s*22px[^}]*background:\s*var\(--accent\)/)
    expect(source).toMatch(/\.label\s*\{[^}]*color:\s*var\(--muted\)[^}]*font:\s*600 13px var\(--round\)/)
    expect(source).toMatch(/\.segs\s*\{[^}]*display:\s*flex[^}]*gap:\s*6px[^}]*width:\s*100%/)
    expect(source).toMatch(/\.segs span\s*\{[^}]*flex:\s*1[^}]*height:\s*40px[^}]*border-radius:\s*10px[^}]*background:\s*var\(--fill\)/)
    expect(source).toMatch(/\.segs span\.done\s*\{[^}]*background:\s*rgba\(10,\s*132,\s*255,\s*0?\.22\)[^}]*color:\s*var\(--accent\)/)
    expect(source).toMatch(/\.segs span\.now\s*\{[^}]*background:\s*var\(--accent\)[^}]*color:\s*#fff/)
    expect(source).toMatch(/\.segs span\.undo\s*\{[^}]*background:\s*var\(--orange\)[^}]*color:\s*#000/)
  })

  // At 390×667 (iPhone SE) the boxes were cut off at the bottom; 390×844 and taller keep the look above.
  it('tightens on short screens only, so the boxes stay in view at 390×667', () => {
    expect(source).toMatch(/\.label\s*\{[^}]*margin-top:\s*-4px/)
    const short = source.indexOf('@media (max-height: 700px)')
    expect(short).toBeGreaterThan(source.indexOf('.segs span.undo'))
    // the last rule in the style, so it outranks the rules above it
    const block = source.slice(short, source.indexOf('</style>'))
    expect(block).toMatch(/\.quiet\s*\{\s*gap:\s*6px;?\s*\}/)
    expect(block).toMatch(/\.label\s*\{\s*margin-top:\s*-2px;?\s*\}/)
    expect(block).toMatch(/\.segs span\s*\{\s*height:\s*34px;?\s*\}/)
    expect(block.match(/\{/g)).toHaveLength(4)
  })
})
