import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './NextButton.vue?raw'
import { NEXT_LABEL } from '../text'
import NextButton from './NextButton.vue'

/*
 * The Next button rendered to a string (there is no DOM test environment): the prototype's round button, a blue
 * "next" icon on the card colour. When it shows and what a press does are `App.test.ts` and `useRoll.test.ts`; its
 * look is `.roundbtn` in `style.css`, which tests can't read (Vitest empties CSS), so the spec's acceptance criteria
 * grep it. Spec: docs/milestones/02-tadaroll/08-hints-on-the-board.md.
 */

const render = () => renderToString(createSSRApp(NextButton))

// the prototype's ICONS.next: a filled triangle, then the bar
const NEXT = ['M6 5.5 15 12l-9 6.5z', 'M18.5 5.5v13']

describe('the Next button', () => {
  it('is a plain round button, not the blue pill, named for a screen reader', async () => {
    const tag = (await render()).match(/^<button[^>]*>/)?.[0] ?? ''
    expect(tag).toContain('type="button"')
    expect(tag.match(/class="([^"]*)"/)?.[1].split(/\s+/)).toEqual(['roundbtn'])
    expect(tag).toContain(`aria-label="${NEXT_LABEL}"`)
    expect(NEXT_LABEL).toBe('Make the next roll')
    expect(source).toContain('NEXT_LABEL')
  })

  it('shows the prototype\'s next icon, 24px, and nothing else', async () => {
    const html = await render()
    const inner = html.replace(/^<button[^>]*>/, '').replace(/<\/button>$/, '')
    const svg = inner.match(/^<svg[^>]*>/)?.[0] ?? ''
    for (const attr of ['viewBox="0 0 24 24"', 'width="24"', 'height="24"', 'fill="none"', 'stroke="currentColor"',
      'stroke-width="2.2"', 'stroke-linecap="round"', 'stroke-linejoin="round"', 'aria-hidden="true"']) {
      expect(svg).toContain(attr)
    }
    const paths = [...inner.matchAll(/<path([^>]*)>/g)].map(m => m[1])
    expect(paths.map(p => p.match(/d="([^"]+)"/)?.[1])).toEqual(NEXT)
    expect(paths[0]).toContain('fill="currentColor"')
    expect(inner).toMatch(/<\/svg>$/)
  })
})
