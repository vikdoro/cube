import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import { useOpening } from '../composables/useOpening'
import TopBar from './TopBar.vue'

/*
 * The top bar rendered to a string (there is no DOM test environment), before and after the opening. Practice and
 * Scramble keep their place while it plays, so nothing in the row moves when they appear, but can't be seen.
 */

const render = () => renderToString(createSSRApp(TopBar))

/** The opening tag of the button whose text is `label`. */
function button(html: string, label: string): string {
  const m = html.match(new RegExp(`(<button[^>]*>)\\s*${label}\\s*</button>`))
  if (!m) throw new Error(`no ${label} button in ${html}`)
  return m[1]
}

const hidden = (tag: string) => /class="[^"]*\bwaiting\b/.test(tag)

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

  it('shows them once the opening ends (or is skipped)', async () => {
    useOpening().finish()
    const html = await render()
    for (const label of ['Practice', 'Scramble']) {
      const tag = button(html, label)
      expect(hidden(tag), tag).toBe(false)
      expect(tag).not.toContain('aria-disabled')
    }
  })
})
