import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './TopBar.vue?raw'
import appSource from '../App.vue?raw'
import { sideColours, SIDES } from '../roll/geometry'
import { SOLVED } from '../roll/model'
import { CLOSE_MENU, MENU, MENU_LINES, TITLE } from '../text'
import TopBar from './TopBar.vue'

/*
 * The top bar rendered to a string (there is no DOM test environment): the title, the two thin blue lines that open the
 * menu and turn into its ✕, and the menu itself, which takes over the view under the title with the goal cube, the two
 * lines and the Hints switch. They replace the ? and the help sheet of milestone 2, feature 7. Focus and the timer are
 * read from the source; their timing is checked by eye. The 3×3's logo, Practice and Scramble and the opening's typing
 * title are gone from the bar. Spec: docs/milestones/03-menu-and-plainer-hints/02-menu-button-and-menu.md.
 */

const render = (open = false, hints = false) => renderToString(createSSRApp({ render: () => h(TopBar, { open, hints }) }))
const buttonTag = (html: string) => html.match(/<button[^>]*>/)?.[0] ?? ''
/** The menu's markup, from its opening tag to the end of the bar. */
const menuOf = (html: string) => html.slice(html.indexOf('<section'))

/** The sides of a cube's markup, in order: class and background colour. */
const sidesOf = (html: string) =>
  [...html.matchAll(/<i class="([a-z])"[^>]*style="background-color:\s*([^;"]+);?"[^>]*><\/i>/g)].map(m => [m[1], m[2].trim()])

const switchTag = (html: string) => html.match(/<button[^>]*role="switch"[^>]*>/)?.[0] ?? ''

describe('the top bar', () => {
  it('is the title "Tadaroll", from the text module', async () => {
    expect(TITLE).toBe('Tadaroll')
    const html = await render()
    expect(html).toMatch(/^<header class="nav"/)
    expect(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim()).toBe(TITLE)
    expect(source).toContain('TITLE')
  })

  it('has nothing else in it but the menu button while the menu is closed', async () => {
    const html = await render()
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).not.toMatch(/<section|class="takeover"|Practice|Scramble|Tadacube/)
  })

  it('has the button after the title: two lines and no ?', async () => {
    const html = await render()
    expect(html).toMatch(/<\/h1><button[^>]*>/)
    const tag = buttonTag(html)
    expect(tag).toContain('type="button"')
    expect(tag.match(/class="([^"]*)"/)?.[1].split(/\s+/)).toEqual(expect.arrayContaining(['iconbtn', 'burger']))
    const inner = html.slice(html.indexOf(tag) + tag.length, html.indexOf('</button>'))
    expect(inner.match(/<span\b[^>]*><\/span>/g)).toHaveLength(2)
    expect(inner.replace(/<span\b[^>]*><\/span>/g, '')).toBe('')
    expect(html).not.toMatch(/<svg|<path|\?/)
    expect(source).not.toMatch(/HELP_LABEL|aria-haspopup/)
  })

  it('is "Menu" and not expanded while the menu is closed', async () => {
    const tag = buttonTag(await render(false))
    expect(MENU).toBe('Menu')
    expect(tag).toContain(`aria-label="${MENU}"`)
    expect(tag).toContain('aria-expanded="false"')
    expect(tag).not.toContain('aria-haspopup')
  })

  it('is "Close menu" and expanded while it is open, the menu right after it', async () => {
    const html = await render(true)
    const tag = buttonTag(html)
    expect(CLOSE_MENU).toBe('Close menu')
    expect(tag).toContain(`aria-label="${CLOSE_MENU}"`)
    expect(tag).toContain('aria-expanded="true"')
    expect(html).toMatch(/<\/span><\/button><section\b/)
    expect(html).toMatch(/<\/section><\/header>$/)
  })

  it('is told whether the menu is open and the setting; it says what is pressed and leaves the state to the app', () => {
    expect(source).toMatch(/defineProps<\{\s*open:\s*boolean;\s*hints:\s*boolean;?\s*\}>/)
    expect(source).toMatch(/defineEmits<\{\s*menu:\s*\[\];\s*close:\s*\[\];\s*hints:\s*\[on:\s*boolean\];?\s*\}>/)
    expect(source).toMatch(/@click="emit\('menu'\)"/)
    expect(source).toMatch(/<section v-if="open"/)
    expect(source).not.toMatch(/emit\('help'\)/)
  })

  it('moves the focus to the switch when the menu opens, and back to the button when it closes', () => {
    expect(source).toMatch(/ref="button"/)
    expect(source).toMatch(/ref="switchrow"/)
    expect(source).toMatch(/watch\(\s*\(\)\s*=>\s*props\.open/)
    expect(source).toMatch(/switchrow\.value\??\.focus\(\)/)
    expect(source).toMatch(/button\.value\??\.focus\(\)/)
    expect(source).toMatch(/flush:\s*'post'/)
  })

  it('draws the prototype\'s lines: 22px by 2px, 8px apart, in the blue, in a borderless 44px round button', () => {
    expect(source).toMatch(/\.iconbtn\s*\{[^}]*width:\s*44px[^}]*height:\s*44px/)
    expect(source).toMatch(/\.iconbtn\s*\{[^}]*border:\s*0[^}]*border-radius:\s*50%/)
    expect(source).toMatch(/\.iconbtn\s*\{[^}]*color:\s*var\(--accent\)[^}]*background:\s*none/)
    expect(source).toMatch(/\.iconbtn:active\s*\{[^}]*background:\s*var\(--fill\)/)
    expect(source).toMatch(/\.burger span\s*\{[^}]*position:\s*absolute[^}]*left:\s*11px[^}]*top:\s*21px[^}]*width:\s*22px[^}]*height:\s*2px[^}]*border-radius:\s*1px[^}]*background:\s*currentColor/)
    expect(source).toMatch(/\.burger span:first-child\s*\{\s*transform:\s*translateY\(-4px\);?\s*\}/)
    expect(source).toMatch(/\.burger span:last-child\s*\{\s*transform:\s*translateY\(4px\);?\s*\}/)
  })

  it('turns the lines into a ✕ in the same spot over .28s while the menu is open, at once with reduced motion', () => {
    expect(source).toMatch(/\.burger\[aria-expanded="true"\] span:first-child\s*\{\s*transform:\s*rotate\(45deg\);?\s*\}/)
    expect(source).toMatch(/\.burger\[aria-expanded="true"\] span:last-child\s*\{\s*transform:\s*rotate\(-45deg\);?\s*\}/)
    expect(source).toMatch(/\.burger span\s*\{[^}]*transition:\s*transform 0?\.28s cubic-bezier\(\.4,\s*0,\s*\.2,\s*1\)/)
    expect(source.slice(source.indexOf('prefers-reduced-motion'))).toMatch(/\.burger span\s*\{[^}]*transition:\s*none/)
  })

  // The lines' right end is as far from the screen's right edge as the title starts from the left: the app's 8px
  // padding plus the bar's 8px. Worked out from the lines' left and width in the 44px button and its negative margin.
  it('lines the lines\' right end up with the screen edge as the title\'s left edge is', () => {
    expect(appSource).toMatch(/\.app\s*\{[^}]*padding-inline:\s*8px/)
    expect(source).toMatch(/\.nav\s*\{[^}]*padding:\s*8px 8px 4px/)
    const left = Number(source.match(/\.burger span\s*\{[^}]*left:\s*([\d.]+)px/)?.[1])
    const width = Number(source.match(/\.burger span\s*\{[^}]*width:\s*([\d.]+)px/)?.[1])
    const margin = Number(source.match(/\.nav \.burger\s*\{[^}]*margin-right:\s*(-?[\d.]+)px/)?.[1])
    expect(margin).toBe(-11)
    expect((44 - (left + width)) + 8 + 8 + margin).toBe(16)
  })

  it('keeps the logo, the title and the button on screen above the menu, and the title can\'t be selected', () => {
    expect(source).toMatch(/\.nav\s*\{[^}]*position:\s*relative[^}]*z-index:\s*16/)
    expect(source).toMatch(/\.logo,\s*h1,\s*\.burger\s*\{[^}]*position:\s*relative[^}]*z-index:\s*1\b/)
    expect(source).toMatch(/\.takeover\s*\{[^}]*z-index:\s*0\b/)
    expect(source).toMatch(/h1\s*\{[^}]*user-select:\s*none[^}]*-webkit-user-select:\s*none/)
    expect(source).toMatch(/h1\s*\{[^}]*cursor:\s*default/)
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
})

describe('the menu', () => {
  it('is a region named "Menu" that takes over the view, its content in one body', async () => {
    const menu = menuOf(await render(true))
    expect(menu).toMatch(/^<section[^>]*class="takeover"/)
    expect(menu.match(/^<section[^>]*>/)?.[0]).toContain(`aria-label="${MENU}"`)
    expect(menu).not.toMatch(/<dialog|role="dialog"/)
    expect(menu).toMatch(/^<section[^>]*><div class="menubody"[^>]*><div class="goal"/)
  })

  it('shows the goal cube, solved and hidden from a screen reader, then the two lines', async () => {
    const menu = menuOf(await render(true))
    const goal = menu.slice(menu.indexOf('class="goal"'))
    expect(goal).toMatch(/^class="goal"[^>]*><div[^>]*class="[^"]*\bbox\b/)
    const cube = goal.slice(0, goal.indexOf('<p'))
    expect(cube).toMatch(/class="[^"]*\bgoalcube\b/)
    expect(cube).toContain('aria-hidden="true"')
    expect(sidesOf(cube)).toEqual(SIDES.map(s => [s, sideColours(SOLVED)[s]]))
    expect(goal.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1].replace(/<br[^>]*>/, '<br>')).toBe(`${MENU_LINES[0]}<br>${MENU_LINES[1]}`)
    expect(goal).toMatch(/<\/p><\/div><button/)
    expect(source).toMatch(/<RollCube\b[^>]*:way="SOLVED"/)
  })

  it('has the Hints switch after the goal: the word, the line under it, and the switch', async () => {
    const menu = menuOf(await render(true))
    const tag = switchTag(menu)
    expect(tag).toContain('type="button"')
    expect(tag).toMatch(/class="switchrow"/)
    const row = menu.slice(menu.indexOf(tag))
    expect(row).toMatch(/^<button[^>]*><span[^>]*><b[^>]*>Hints<\/b><small[^>]*>Shows each roll, one routine at a time<\/small><\/span><i class="switch"[^>]*aria-hidden="true"[^>]*><\/i><\/button><\/div><\/section><\/header>$/)
    const labelledby = tag.match(/aria-labelledby="([^"]+)"/)?.[1] ?? ''
    const describedby = tag.match(/aria-describedby="([^"]+)"/)?.[1] ?? ''
    expect(labelledby).not.toBe('')
    expect(describedby).not.toBe('')
    expect(row).toContain(`<b id="${labelledby}"`)
    expect(row).toContain(`<small id="${describedby}"`)
    expect(source).toMatch(/HINTS_NOTE/)
  })

  it('shows the setting it is given: off, or on', async () => {
    expect(switchTag(await render(true, false))).toContain('aria-checked="false"')
    expect(switchTag(await render(true, true))).toContain('aria-checked="true"')
  })

  it('takes no words of its own: they come from the text module', () => {
    const template = source.slice(source.indexOf('<template>'), source.lastIndexOf('</template>'))
    expect(template).not.toMatch(/Menu|Drag a row|Get every|Hints<|Shows each roll|Close/)
    expect(source).toContain('MENU_LINES')
  })

  it('on a tap says the new setting; turning Hints on closes it after 260 ms, turning it off keeps it open', () => {
    expect(source).toMatch(/emit\('hints',/)
    expect(source).toMatch(/setTimeout\(/)
    expect(source).toMatch(/\b260\b/)
    expect(source).toMatch(/emit\('close'\)/)
    expect(source).toMatch(/clearTimeout\(/)
    expect(source).toMatch(/onBeforeUnmount\(/)
  })

  it('covers the view under the title on the black, as the prototype\'s takeover', () => {
    expect(source).toMatch(/\.takeover\s*\{[^}]*position:\s*fixed[^}]*inset:\s*0[^}]*background:\s*var\(--bg\)[^}]*display:\s*grid[^}]*place-items:\s*center/)
    expect(source).toMatch(/\.takeover\s*\{[^}]*padding:\s*72px 24px calc\(40px \+ env\(safe-area-inset-bottom, 0px\)\)/)
    expect(source).toMatch(/\.menubody\s*\{[^}]*width:\s*min\(360px,\s*100%\)[^}]*display:\s*grid[^}]*gap:\s*28px/)
    expect(source).toMatch(/\.goal\s*\{[^}]*flex-direction:\s*column[^}]*align-items:\s*center[^}]*gap:\s*22px[^}]*text-align:\s*center/)
    expect(source).toMatch(/\.goalcube\s*\{[^}]*width:\s*120px[^}]*height:\s*120px/)
    expect(source).toMatch(/\.goalcube :deep\(\.u\)\s*\{[^}]*border-radius:\s*7px/)
    expect(source).toMatch(/\.goal p\s*\{[^}]*margin:\s*0[^}]*color:\s*var\(--muted\)[^}]*font-size:\s*17px[^}]*line-height:\s*1\.45/)
  })

  it('draws the switch on a card: grey off, green on, the knob moved over', () => {
    expect(source).toMatch(/\.switchrow\s*\{[^}]*width:\s*100%[^}]*display:\s*flex[^}]*padding:\s*14px 16px[^}]*border-radius:\s*14px[^}]*background:\s*var\(--card\)/)
    expect(source).toMatch(/\.switch\s*\{[^}]*width:\s*51px[^}]*height:\s*31px[^}]*border-radius:\s*16px[^}]*background:\s*var\(--fill-press\)/)
    expect(source).toMatch(/\.switch::after\s*\{[^}]*width:\s*27px[^}]*height:\s*27px[^}]*border-radius:\s*50%[^}]*background:\s*#fff/)
    expect(source).toMatch(/\[aria-checked="true"\] \.switch\s*\{[^}]*background:\s*var\(--green\)/)
    expect(source).toMatch(/\[aria-checked="true"\] \.switch::after\s*\{[^}]*transform:\s*translateX\(20px\)/)
  })

  it('fades in with its content rising slightly, and with reduced motion shows at once', () => {
    expect(source).toMatch(/\.takeover\s*\{[^}]*animation:\s*fade-in 0?\.22s ease-out/)
    expect(source).toMatch(/\.menubody\s*\{[^}]*animation:\s*rise-in 0?\.3s ease-out/)
    expect(source).toMatch(/@keyframes fade-in\s*\{\s*from\s*\{\s*opacity:\s*0;?\s*\}\s*\}/)
    expect(source).toMatch(/@keyframes rise-in\s*\{\s*from\s*\{\s*opacity:\s*0;\s*transform:\s*translateY\(12px\);?\s*\}\s*\}/)
    const reduced = source.slice(source.indexOf('prefers-reduced-motion'))
    expect(reduced).toMatch(/\.takeover,\s*\.menubody\s*\{[^}]*animation:\s*none/)
    expect(reduced).toMatch(/\.switch,\s*\.switch::after\s*\{[^}]*transition:\s*none/)
  })
})
