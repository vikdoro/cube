import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import { useOpening } from '../composables/useOpening'
import { OPENING } from '../opening'
import TopBar from './TopBar.vue'

/*
 * The top bar rendered to a string (there is no DOM test environment), before and after the opening. Practice and
 * Scramble keep their place while it plays, so nothing in the row moves when they appear, but can't be seen.
 */

const render = () => renderToString(createSSRApp(TopBar))

/** The opening tag of the button whose text is `label`, compared as a string: no regex built from a variable. */
function button(html: string, label: string): string {
  for (const [, tag, text] of html.matchAll(/(<button[^>]*>)([\s\S]*?)<\/button>/g))
    if (text.trim() === label) return tag
  throw new Error(`no ${label} button in ${html}`)
}

const hidden = (tag: string) => /class="[^"]*\bwaiting\b/.test(tag)

/** The logo button's opening tag and inner HTML. */
function logo(html: string): { tag: string; inner: string } {
  const m = html.match(/(<button class="logo[^"]*"[^>]*>)([\s\S]*?)<\/button>/)
  if (!m) throw new Error(`no logo in ${html}`)
  return { tag: m[1], inner: m[2] }
}

/** The letters of "Tada" laid out in the logo, each with whether it is hidden (not shown yet). */
const letters = (inner: string) =>
  [...inner.matchAll(/<span class="([^"]*\bletter\b[^"]*)"[^>]*>([^<]*)<\/span>/g)]
    .map(m => ({ char: m[2], unseen: /\bunseen\b/.test(m[1]) }))

const textOf = (inner: string) => inner.replace(/<[^>]*>/g, '').replace(/<!--.*?-->/g, '')

describe('the top bar during the opening', () => {
  it('keeps Practice and Scramble in the row but hidden while the opening plays', async () => {
    expect(useOpening().playing.value).toBe(true)
    const html = await render()
    for (const label of ['Practice', 'Scramble']) {
      const tag = button(html, label)
      expect(hidden(tag), tag).toBe(true)
      expect(tag).not.toContain('aria-disabled')
    }
  })

  it('keeps the logo visible, typing in, and blocked', async () => {
    const html = await render()
    const logo = html.match(/<button class="logo[^"]*"[^>]*>/)?.[0] ?? ''
    expect(hidden(logo)).toBe(false)
    expect(logo).toContain('aria-disabled="true"')
  })

  // finding 2026-12-07: lower-case "cube" holds its final place from the start, the space for "Tada" kept (hidden) to its left
  it('lays out all of "Tada" from the start, hidden, in front of "cube"', async () => {
    const { inner } = logo(await render())
    expect(letters(inner)).toEqual([...'Tada'].map(char => ({ char, unseen: true })))
    expect(textOf(inner)).toBe('Tadacube')
  })

  it('shows "Ta" on its beat and keeps "da" laid out but hidden', async () => {
    const o = useOpening()
    o.start(0)
    o.tick(OPENING.beats[0])
    expect(o.playing.value).toBe(true)
    const { tag, inner } = logo(await render())
    expect(letters(inner)).toEqual([
      { char: 'T', unseen: false }, { char: 'a', unseen: false }, { char: 'd', unseen: true }, { char: 'a', unseen: true }])
    expect(textOf(inner)).toBe('Tadacube')
    expect(tag).toContain('aria-label="Tadacube"')
  })

  it('shows them once the opening ends (or is skipped)', async () => {
    useOpening().finish()
    const html = await render()
    for (const label of ['Practice', 'Scramble']) {
      const tag = button(html, label)
      expect(hidden(tag), tag).toBe(false)
      expect(tag).not.toContain('aria-disabled')
    }
  })

  it('ends as the logo with the same letters laid out, all shown, named by its text', async () => {
    const { tag, inner } = logo(await render())
    expect(letters(inner)).toEqual([...'Tada'].map(char => ({ char, unseen: false })))
    expect(textOf(inner)).toBe('Tadacube')
    expect(tag).not.toContain('aria-label')
    expect(tag).not.toContain('aria-disabled')
  })
})
