import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './ScrambleButton.vue?raw'
import { SCRAMBLE } from '../text'
import ScrambleButton from './ScrambleButton.vue'

/*
 * The Scramble button rendered to a string (there is no DOM test environment): the prototype's small blue pill, a
 * shuffle icon then the word. When it shows and what a press does are `App.test.ts` and `useRoll.test.ts`; its look
 * is in `style.css`, which tests can't read (Vitest empties CSS), so the spec's acceptance criteria grep it.
 * Spec: docs/milestones/02-tadaroll/06-scramble-once-solved.md.
 */

const render = () => renderToString(createSSRApp(ScrambleButton))

// the prototype's ICONS.shuffle
const SHUFFLE = ['M16 3.5h4.5V8', 'M3.5 20 20.5 3.5', 'M20.5 16v4.5H16', 'm14.5 14.5 6 6', 'M3.5 4 9 9.5']

describe('the Scramble button', () => {
  it('is a plain button, the round button\'s blue pill', async () => {
    const html = await render()
    const tag = html.match(/^<button[^>]*>/)?.[0] ?? ''
    expect(tag).toContain('type="button"')
    const cls = tag.match(/class="([^"]*)"/)?.[1].split(/\s+/) ?? []
    expect(cls).toEqual(expect.arrayContaining(['roundbtn', 'go', 'pill']))
  })

  it('shows the shuffle icon, 17px, then the word from the text module', async () => {
    const html = await render()
    const inner = html.replace(/^<button[^>]*>/, '').replace(/<\/button>$/, '')
    const svg = inner.match(/^<svg[^>]*>/)?.[0] ?? ''
    expect(svg, 'the icon comes first').not.toBe('')
    for (const attr of ['viewBox="0 0 24 24"', 'width="17"', 'height="17"', 'fill="none"', 'stroke="currentColor"',
      'stroke-width="2.2"', 'stroke-linecap="round"', 'stroke-linejoin="round"', 'aria-hidden="true"']) {
      expect(svg).toContain(attr)
    }
    expect([...inner.matchAll(/<path d="([^"]+)"/g)].map(m => m[1])).toEqual(SHUFFLE)
    expect(inner).toMatch(new RegExp(`</svg><span>${SCRAMBLE}</span>$`))
    expect(SCRAMBLE).toBe('Scramble')
    expect(source).toContain('SCRAMBLE')
  })

  it('has no label of its own: the word names it', async () => {
    expect(await render()).not.toContain('aria-label')
  })
})
