import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './TopBar.vue?raw'
import { HELP_LABEL, TITLE } from '../text'
import TopBar from './TopBar.vue'

/*
 * The top bar rendered to a string (there is no DOM test environment): the title, and the thin blue ? that opens the
 * help sheet (feature 7, docs/milestones/02-tadaroll/07-help-sheet.md). The 3×3's logo, Practice and Scramble and the
 * opening's typing title are gone from it.
 */

const render = () => renderToString(createSSRApp(TopBar))

// the prototype's Q_PATH
const Q_PATH = 'M4.9 5.2C5.1 3.6 6.3 2.6 7.9 2.6c1.8 0 3 1.1 3 2.6 0 1.1-.6 1.8-1.5 2.4-1 .6-1.45 1.2-1.45 2.3v.3'

describe('the top bar', () => {
  it('is the title "Tadaroll", from the text module', async () => {
    expect(TITLE).toBe('Tadaroll')
    const html = await render()
    expect(html).toMatch(/^<header class="nav"/)
    expect(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim()).toBe(TITLE)
    expect(source).toContain('TITLE')
  })

  it('has nothing else in it but the ?', async () => {
    const html = await render()
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).not.toMatch(/Practice|Scramble|Tadacube/)
  })

  it('has the ? after the title: a plain button named for a screen reader, that opens a dialog', async () => {
    const html = await render()
    expect(html).toMatch(/<\/h1><button[^>]*>/)
    const tag = html.match(/<button[^>]*>/)?.[0] ?? ''
    expect(tag).toContain('type="button"')
    expect(tag.match(/class="([^"]*)"/)?.[1].split(/\s+/)).toContain('iconbtn')
    expect(tag).toContain(`aria-label="${HELP_LABEL}"`)
    expect(tag).toContain('aria-haspopup="dialog"')
    expect(source).toContain('HELP_LABEL')
  })

  it('draws the ? as the prototype\'s thin line with round ends and a dot, 24px', async () => {
    const html = await render()
    const inner = html.slice(html.indexOf('<button')).replace(/^<button[^>]*>/, '').replace(/<\/button>[\s\S]*$/, '')
    const svg = inner.match(/^<svg[^>]*>/)?.[0] ?? ''
    expect(svg, 'the button holds the icon alone').not.toBe('')
    for (const attr of ['viewBox="0 0 16 16"', 'width="24"', 'height="24"', 'fill="none"', 'stroke="currentColor"',
      'stroke-width="1.55"', 'stroke-linecap="round"', 'stroke-linejoin="round"', 'aria-hidden="true"']) {
      expect(svg).toContain(attr)
    }
    expect([...inner.matchAll(/<path d="([^"]+)"/g)].map(m => m[1])).toEqual([Q_PATH])
    const dot = inner.match(/<circle[^>]*>/)?.[0] ?? ''
    for (const attr of ['cx="7.95"', 'cy="13.08"', 'r="1.03"', 'fill="currentColor"', 'stroke="none"']) {
      expect(dot).toContain(attr)
    }
    expect(inner).toMatch(/<\/svg>$/)
  })

  it('says when the ? is pressed, and leaves opening the sheet to the app', () => {
    expect(source).toMatch(/defineEmits<\{\s*help:\s*\[\]\s*\}>/)
    expect(source).toMatch(/@click="emit\('help'\)"/)
  })

  it('keeps the prototype\'s look: a borderless blue 44px round button, its glyph lined up with the screen edge', () => {
    expect(source).toMatch(/\.iconbtn\s*\{[^}]*width:\s*44px[^}]*height:\s*44px/)
    expect(source).toMatch(/\.iconbtn\s*\{[^}]*border:\s*0[^}]*border-radius:\s*50%/)
    expect(source).toMatch(/\.iconbtn\s*\{[^}]*color:\s*var\(--accent\)[^}]*background:\s*none/)
    expect(source).toMatch(/\.iconbtn:active\s*\{[^}]*background:\s*var\(--fill\)/)
    expect(source).toMatch(/\.nav \.iconbtn\s*\{[^}]*margin-right:\s*-16px/)
  })

  it('knows nothing of the 3×3 or the opening', () => {
    expect(source).not.toMatch(/flatcube|useOpening|usePlayer|usePractice|useSheets|board'/)
  })

  it('keeps the prototype\'s title: 26px bold', () => {
    expect(source).toMatch(/font-size:\s*26px/)
    expect(source).toMatch(/font-weight:\s*700/)
  })
})
