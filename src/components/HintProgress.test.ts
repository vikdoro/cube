import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './HintProgress.vue?raw'
import type { Progress } from '../roll/hints'
import { hintStage, STAGE_NAMES } from '../text'
import HintProgress from './HintProgress.vue'

/*
 * The hint's progress rendered to a string (there is no DOM test environment): a dot per stage, all one size (the
 * current one blue, finished ones a dimmer blue, later ones grey), and the stage's name. No box per roll. It draws
 * the `progress()` it is given; when it shows is `App.test.ts`.
 * Spec: docs/milestones/03-menu-and-plainer-hints/01-plainer-hint-progress.md.
 */

const render = (progress: Progress) => renderToString(createSSRApp({ render: () => h(HintProgress, { progress }) }))

const HALF: Progress = { stage: 1, stages: 4, kind: 'half' }
const WHITE: Progress = { stage: 0, stages: 2, kind: 'white' }

/** The opening tag of the first div whose class is exactly `cls`. Literal regexes only (Semgrep flags a regex built
 *  from a variable), so the class is compared as a string. */
const tagOf = (html: string, cls: string) =>
  [...html.matchAll(/<div[^>]*class="([^"]*)"[^>]*>/g)].find(m => m[1] === cls)?.[0] ?? ''
/** The classes of the dots inside `.pips`, in order ('' for none). */
function dots(html: string) {
  const open = tagOf(html, 'pips')
  if (!open) return null
  const rest = html.slice(html.indexOf(open) + open.length)
  const body = rest.slice(0, rest.indexOf('</div>'))
  return [...body.matchAll(/<i(?: class="([^"]*)")?[^>]*><\/i>/g)].map(m => m[1] ?? '')
}
/** The body of the CSS rule whose selector is exactly `sel` (string search, no regex built from it), or null. */
function rule(css: string, sel: string) {
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) if (m[1].trim() === sel) return m[2]
  return null
}

describe('the hint\'s progress', () => {
  it('is one block: the dots, then the name, and nothing else', async () => {
    const html = await render(HALF)
    expect(html).toMatch(/^<div[^>]*class="quiet"[^>]*><div[^>]*class="pips"[^>]*>(?:<!--[^>]*-->|<i[^>]*><\/i>)+<\/div><div[^>]*class="label"[^>]*>[^<]*<\/div><\/div>$/)
  })

  it('has a dot per stage: finished ones done, the current one now, later ones plain', async () => {
    expect(dots(await render(HALF))).toEqual(['done', 'now', '', ''])
    expect(dots(await render(WHITE))).toEqual(['now', ''])
    expect(dots(await render({ stage: 2, stages: 3, kind: 'quarter' }))).toEqual(['done', 'done', 'now'])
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
    expect(label(await render({ ...HALF, kind: 'quarter' }))).toBe(STAGE_NAMES.quarter)
    expect(source).toContain('STAGE_NAMES')
  })

  it('has no box per roll: no boxes, arrows or roll count', async () => {
    const html = await render(HALF)
    expect(html).not.toMatch(/class="segs"|<span\b|[→←↑↓]|Roll \d/)
    expect(source).not.toMatch(/segs|undo|rollArrow|hintRoll|progress\.(rolls|done|back)/)
  })

  it('has the prototype\'s look: round dots of one size, 7px apart, the same colours', () => {
    expect(source).toMatch(/\.quiet\s*\{[^}]*display:\s*grid[^}]*gap:\s*10px[^}]*justify-items:\s*center/)
    expect(source).toMatch(/\.pips\s*\{[^}]*display:\s*flex[^}]*gap:\s*7px[^}]*align-items:\s*center/)
    const dot = rule(source, '.pips i')
    expect(dot).toMatch(/width:\s*8px/)
    expect(dot).toMatch(/height:\s*8px/)
    expect(dot).toMatch(/border-radius:\s*50%/)
    expect(dot).toMatch(/background:\s*var\(--fill-press\)/)
    expect(dot).not.toMatch(/transition:[^;]*width/)
    expect(rule(source, '.pips i.done')).toMatch(/^\s*background:\s*rgba\(10,\s*132,\s*255,\s*0?\.45\);?\s*$/)
    expect(rule(source, '.pips i.now')).toMatch(/^\s*background:\s*var\(--accent\);?\s*$/)
    expect(source).toMatch(/\.label\s*\{[^}]*color:\s*var\(--muted\)[^}]*font:\s*600 13px var\(--round\)[^}]*margin-top:\s*-4px/)
  })

  // Feature 5 (docs/milestones/03-menu-and-plainer-hints/05-short-screens-again.md) kept it for Safari on an iPhone SE
  // (390×553); since the handle at the bottom (2026-12-10) it applies up to 700px, so the name clears it at 390×667.
  it('keeps the short-screen rule for the dots and the name up to 700px', () => {
    expect(source).not.toContain('640px')
    const short = source.indexOf('@media (max-height: 700px)')
    expect(short).toBeGreaterThan(-1)
    expect(short).toBeGreaterThan(source.indexOf('.label {'))
    const block = source.slice(short, source.indexOf('</style>'))
    expect(block).toMatch(/\.quiet\s*\{\s*gap:\s*6px;?\s*\}/)
    expect(block).toMatch(/\.label\s*\{\s*margin-top:\s*-2px;?\s*\}/)
    expect(block.match(/\{/g)).toHaveLength(3)
    const why = source.slice(source.lastIndexOf('/*', short), short)
    expect(why).toMatch(/553/)
    expect(why).toMatch(/667/)
    expect(why).toMatch(/handle/)
  })
})
