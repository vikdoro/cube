import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './TopBar.vue?raw'
import { sideColours, SIDES } from '../roll/geometry'
import { SOLVED } from '../roll/model'
import { TITLE } from '../text'
import TopBar from './TopBar.vue'

/*
 * The top bar rendered to a string (there is no DOM test environment): a small solved cube as a logo and the title,
 * nothing else. The two thin blue lines that opened the menu and the menu that took over the view are gone (2026-12-10):
 * the handle at the bottom opens the menu now (GameMenu.test.ts). The 3×3's logo, Practice and Scramble and the
 * opening's typing title are gone from the bar. Spec: docs/milestones/03-menu-and-plainer-hints/02-menu-button-and-menu.md.
 */

const render = () => renderToString(createSSRApp({ render: () => h(TopBar) }))

/** The sides of a cube's markup, in order: class and background colour. */
const sidesOf = (html: string) =>
  [...html.matchAll(/<i class="([a-z])"[^>]*style="background-color:\s*([^;"]+);?"[^>]*><\/i>/g)].map(m => [m[1], m[2].trim()])

describe('the top bar', () => {
  it('is the title "Tadaroll", from the text module', async () => {
    expect(TITLE).toBe('Tadaroll')
    const html = await render()
    expect(html).toMatch(/^<header class="nav"/)
    expect(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim()).toBe(TITLE)
    expect(source).toContain('TITLE')
  })

  it('knows nothing of the 3×3 or the opening', () => {
    expect(source).not.toMatch(/flatcube|useOpening|usePlayer|usePractice|useSheets|board'/)
  })

  it('keeps the prototype\'s title: 24px bold', () => {
    expect(source).toMatch(/h1\s*\{[^}]*font-size:\s*24px[^}]*font-weight:\s*700[^}]*letter-spacing:\s*-0?\.02em/)
    expect(source).not.toMatch(/font-size:\s*26px/)
  })

  // The logo: a small solved cube before the title, so the solved state is always quietly on screen (2026-12-10).
  it('has a small solved cube before the title as its logo, hidden from a screen reader and not a control', async () => {
    const html = await render()
    const lead = html.slice(html.indexOf('>') + 1, html.indexOf('<h1'))
    expect(lead).toMatch(/^<div[^>]*class="[^"]*\bbox\b[^"]*\blogo\b|^<div[^>]*class="[^"]*\blogo\b[^"]*\bbox\b/)
    expect(lead.match(/^<div[^>]*>/)?.[0]).toContain('aria-hidden="true"')
    expect(lead).not.toMatch(/<button|tabindex|role=|@click|href/)
    expect(sidesOf(lead)).toEqual(SIDES.map(s => [s, sideColours(SOLVED)[s]]))
    expect(lead).toMatch(/<\/div>$/)
    expect(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim()).toBe(TITLE)
    expect(source).toMatch(/<RollCube\b[^>]*:way="SOLVED"[^>]*class="logo"[^>]*aria-hidden="true"[^>]*\/>\s*<h1>/)
  })

  it('draws the logo 28px square with the top\'s corner at 8%, 10px from the title, never moving', () => {
    expect(source).toMatch(/\.logo\s*\{[^}]*width:\s*28px[^}]*height:\s*28px[^}]*flex:\s*none[^}]*cursor:\s*default/)
    expect(source).toMatch(/\.logo :deep\(\.u\)\s*\{[^}]*border-radius:\s*8%/)
    expect(source).toMatch(/\.nav\s*\{[^}]*gap:\s*10px/)
    expect(source).not.toMatch(/\.logo[^{]*\{[^}]*(animation|transition|transform)/)
  })

  it('has the logo and the title and nothing else: no button, no menu, no ?', async () => {
    const html = await render()
    expect(html).toMatch(/^<header class="nav"[^>]*><div[^>]*class="[^"]*\blogo\b[\s\S]*<\/h1><\/header>$/)
    expect(html).not.toMatch(/<button|<section|<svg|class="takeover"|class="burger"|Practice|Scramble|Tadacube|\?/)
  })

  it('takes no props and says nothing: the menu is GameMenu.vue\'s', () => {
    expect(source).not.toMatch(/defineProps|defineEmits|emit\(|watch\(|focus\(|setTimeout/)
    expect(source).not.toMatch(/\b(MENU|CLOSE_MENU|MENU_LINES|HINTS|HINTS_NOTE)\b/)
    expect(source).not.toMatch(/burger|iconbtn|takeover|menubody|switchrow|@keyframes|prefers-reduced-motion/)
    expect(source).not.toMatch(/\.logo,\s*h1/)
  })

  it('keeps the bar\'s layout and an unselectable title', () => {
    expect(source).toMatch(/\.nav\s*\{[^}]*display:\s*flex[^}]*align-items:\s*center[^}]*padding:\s*8px 8px 4px[^}]*min-height:\s*56px/)
    expect(source).toMatch(/h1\s*\{[^}]*user-select:\s*none[^}]*-webkit-user-select:\s*none/)
    expect(source).toMatch(/h1\s*\{[^}]*cursor:\s*default/)
  })
})
