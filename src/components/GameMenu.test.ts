import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sideColours, SIDES } from '../roll/geometry'
import { SOLVED } from '../roll/model'
import { CLOSE_MENU, HINTS, HINTS_NOTE, MENU, MENU_LINES } from '../text'

/*
 * The handle near the bottom edge and the menu it opens, rendered to a string (there is no DOM test environment): two
 * grey bars with a small ? between them, a tap or a pull up opens the menu, a sheet from the bottom over a veil with
 * a grab bar, "How to play" and its ✕, the two lines with the goal cube under them, and the Hints switch. It replaces the two
 * lines top right and the menu that took over the view. Pulls, focus and the timer are read from the source; their
 * feel is checked by eye. Spec: docs/milestones/03-menu-and-plainer-hints/02-menu-button-and-menu.md (2026-12-10).
 *
 * The component is loaded with `import.meta.glob`, so this file loads (and its tests fail one by one) while
 * GameMenu.vue doesn't exist yet.
 */

// Hints are off for now (`HINTS_ENABLED` in src/flags.ts, 2026-12-10). The switch stays in the code, so it is tested with
// the flag on; "hints off for now" at the end turns it off.
const flags = vi.hoisted(() => ({ HINTS_ENABLED: true }))
vi.mock('../flags', () => flags)
afterEach(() => { flags.HINTS_ENABLED = true })

const sources = import.meta.glob<string>('./GameMenu.vue', { query: '?raw', import: 'default', eager: true })
const components = import.meta.glob<{ default: object }>('./GameMenu.vue', { eager: true })
const source = sources['./GameMenu.vue'] ?? ''
const GameMenu = components['./GameMenu.vue']?.default

/** The menu rendered, wrapped in a div so its two roots (the handle, the menu) come out as one string. */
async function render(open = false, hints = false) {
  expect(GameMenu, 'src/components/GameMenu.vue').toBeDefined()
  const html = await renderToString(createSSRApp({ render: () => h('div', [h(GameMenu as never, { open, hints })]) }))
  return html.replace(/^<div>/, '').replace(/<\/div>$/, '').replace(/<!--\[-->|<!--\]-->/g, '')
}
const handleTag = (html: string) => html.match(/<button[^>]*class="pull"[^>]*>/)?.[0] ?? ''
/** The menu's markup: the veil to the end. */
const menuOf = (html: string) => html.indexOf('class="veil"') < 0 ? '' : html.slice(html.lastIndexOf('<div', html.indexOf('class="veil"')))
const switchTag = (html: string) => html.match(/<button[^>]*role="switch"[^>]*>/)?.[0] ?? ''
/** The sides of a cube's markup, in order: class and background colour. */
const sidesOf = (html: string) =>
  [...html.matchAll(/<i class="([a-z])"[^>]*style="background-color:\s*([^;"]+);?"[^>]*><\/i>/g)].map(m => [m[1], m[2].trim()])
/** The body of the CSS rule whose selector is exactly `sel` (string search, no regex built from it), or ''. */
function rule(sel: string) {
  for (const m of source.matchAll(/([^{}]+)\{([^}]*)\}/g)) if (m[1].trim() === sel) return m[2]
  return ''
}

describe('the handle', () => {
  it('is a button first, then nothing else while the menu is closed', async () => {
    const html = await render()
    expect(html).toMatch(/^<button[^>]*class="pull"/)
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).not.toMatch(/class="veil"|class="bsheet"|role="dialog"/)
  })

  it('is "Menu", not expanded and not inert while closed; expanded and inert while open', async () => {
    const closed = handleTag(await render(false))
    expect(MENU).toBe('Menu')
    expect(closed).toContain('type="button"')
    expect(closed).toContain(`aria-label="${MENU}"`)
    expect(closed).toContain('aria-expanded="false"')
    expect(closed).not.toMatch(/\binert\b/)
    const open = handleTag(await render(true))
    expect(open).toContain(`aria-label="${MENU}"`)
    expect(open).toContain('aria-expanded="true"')
    expect(open).toMatch(/\binert\b/)
    expect(open).not.toContain('aria-haspopup')
  })

  it('holds a bar, the prototype\'s ? drawn as a line with round ends, and a bar, with no words', async () => {
    const html = await render()
    const tag = handleTag(html)
    const inner = html.slice(html.indexOf(tag) + tag.length, html.indexOf('</button>'))
    expect(inner).toMatch(/^<span class="rowq"[^>]*><span class="bar"[^>]*><\/span><svg[^>]*>[\s\S]*<\/svg><span class="bar"[^>]*><\/span><\/span>$/)
    const svg = inner.match(/<svg[^>]*>/)?.[0] ?? ''
    for (const attr of ['viewBox="0 0 16 16"', 'width="17"', 'height="17"', 'fill="none"', 'stroke="currentColor"',
      'stroke-width="1.7"', 'stroke-linecap="round"', 'stroke-linejoin="round"', 'aria-hidden="true"']) {
      expect(svg, attr).toContain(attr)
    }
    expect(inner).toContain('d="M4.9 5.2C5.1 3.6 6.3 2.6 7.9 2.6c1.8 0 3 1.1 3 2.6 0 1.1-.6 1.8-1.5 2.4-1 .6-1.45 1.2-1.45 2.3v.3"')
    expect(inner).toMatch(/<circle[^>]*cx="7.95"[^>]*cy="13.08"[^>]*r="1.1"/)
    expect(inner.match(/<svg/g)).toHaveLength(1)
    expect(inner.replace(/<[^>]*>/g, '').trim()).toBe('')
  })

  it('sits fixed near the bottom edge, centred, 160px wide and at least 44px tall, with no background', () => {
    const pull = rule('.pull')
    expect(pull).toMatch(/position:\s*fixed/)
    expect(pull).toMatch(/left:\s*50%/)
    expect(pull).toMatch(/bottom:\s*calc\(14px \+ env\(safe-area-inset-bottom, 0px\)\)/)
    expect(pull).toMatch(/transform:\s*translateX\(-50%\)/)
    expect(pull).toMatch(/border:\s*0/)
    expect(pull).toMatch(/background:\s*none/)
    expect(pull).toMatch(/width:\s*160px/)
    expect(pull).toMatch(/min-height:\s*44px/)
    expect(pull).toMatch(/touch-action:\s*none/)
    expect(pull).toMatch(/z-index:\s*16\b/)
    expect(pull).toMatch(/color:\s*var\(--muted\)/)
  })

  it('draws grey bars 22×5px, 7px from the ?, that go lighter and 26px wide while pressed', () => {
    expect(rule('.rowq')).toMatch(/display:\s*flex[\s\S]*align-items:\s*center[\s\S]*gap:\s*7px/)
    const bar = rule('.bar')
    expect(bar).toMatch(/width:\s*22px/)
    expect(bar).toMatch(/height:\s*5px/)
    expect(bar).toMatch(/border-radius:\s*3px/)
    expect(bar).toMatch(/background:\s*#48484a/)
    expect(bar).toMatch(/transition:\s*background-color 0?\.2s,\s*width 0?\.2s/)
    const pressed = rule('.pull:active .bar')
    expect(pressed).toMatch(/background:\s*var\(--muted\)/)
    expect(pressed).toMatch(/width:\s*26px/)
    expect(rule('.pull svg')).toMatch(/display:\s*block/)
  })

  it('opens the menu on a tap, and on a pull up of more than 24px whose closing click is swallowed', () => {
    expect(source).toMatch(/ref="handle"/)
    expect(source).toMatch(/class="pull"[^>]*@pointerdown="lift"|@pointerdown="lift"[^>]*class="pull"/)
    expect(source).toMatch(/@click="tap"/)
    expect(source).toMatch(/emit\('menu'\)/)
    expect(source).toMatch(/-24\b/)
    expect(source).toMatch(/\bswallow\b/)
    expect(source).toMatch(/window\.addEventListener\('pointermove'/)
    expect(source).toMatch(/window\.removeEventListener\('pointermove'/)
    expect(source).toMatch(/window\.addEventListener\('pointercancel'/)
  })
})

describe('the menu', () => {
  it('is a dialog named "How to play" in a sheet on a veil, after the handle', async () => {
    const html = await render(true)
    const menu = menuOf(html)
    expect(menu).toMatch(/^<div[^>]*class="veil"[^>]*><section[^>]*class="bsheet/)
    expect(html.indexOf('class="pull"')).toBeLessThan(html.indexOf('class="veil"'))
    const sheet = menu.match(/<section[^>]*>/)?.[0] ?? ''
    expect(sheet).toContain('role="dialog"')
    expect(sheet).toContain('aria-modal="true"')
    const labelledby = sheet.match(/aria-labelledby="([^"]+)"/)?.[1] ?? ''
    expect(labelledby).not.toBe('')
    // the scoped style adds a data-v attribute to every element, so the heading's tag is matched loosely
    const heading = menu.match(/<h2 [^>]*>How to play<\/h2>/)?.[0] ?? ''
    expect(heading).toContain(`id="${labelledby}"`)
    expect(menu).not.toMatch(/<dialog/)
    expect(menu).toMatch(/<\/section><\/div>$/)
  })

  it('has the grab bar, then the head: the heading and a round ✕ "Close menu"', async () => {
    const menu = menuOf(await render(true))
    const body = menu.slice(menu.indexOf('<section'))
    expect(body).toMatch(/^<section[^>]*><div class="grab"[^>]*aria-hidden="true"[^>]*><\/div><div class="head"[^>]*><h2/)
    const close = body.match(/<button[^>]*class="close"[^>]*>([^<]*)<\/button>/)
    expect(CLOSE_MENU).toBe('Close menu')
    expect(close?.[0]).toContain(`aria-label="${CLOSE_MENU}"`)
    expect(close?.[0]).toContain('type="button"')
    expect(close?.[1]).toBe('✕')
    expect(body).toMatch(/<\/h2><button[^>]*class="close"[^>]*>✕<\/button><\/div><div class="menubody"/)
  })

  it('shows the two lines, then the goal cube under them, solved and hidden from a screen reader', async () => {
    const menu = menuOf(await render(true))
    const goal = menu.slice(menu.indexOf('class="goal"'))
    expect(menu).toMatch(/<div class="menubody"[^>]*><div class="goal"/)
    expect(goal).toMatch(/^class="goal"[^>]*><p[^>]*>[\s\S]*?<\/p><div[^>]*class="[^"]*\bbox\b/)
    const cube = goal.slice(goal.indexOf('</p>'), goal.indexOf('<button'))
    expect(cube).toMatch(/class="[^"]*\bgoalcube\b/)
    expect(cube).toContain('aria-hidden="true"')
    expect(sidesOf(cube)).toEqual(SIDES.map(s => [s, sideColours(SOLVED)[s]]))
    expect(goal.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1].replace(/<br[^>]*>/, '<br>')).toBe(`${MENU_LINES[0]}<br>${MENU_LINES[1]}`)
    expect(goal).not.toMatch(/<\/p><\/div><button/)
    expect(source).toMatch(/<RollCube\b[^>]*:way="SOLVED"[^>]*class="goalcube"/)
  })

  it('has the Hints switch last: the word, the line under it, and the switch, showing the setting', async () => {
    const menu = menuOf(await render(true))
    const tag = switchTag(menu)
    expect(tag).toContain('type="button"')
    expect(tag).toMatch(/class="switchrow"/)
    const row = menu.slice(menu.indexOf(tag))
    expect(row).toMatch(/^<button[^>]*><span[^>]*><b[^>]*>Hints<\/b><small[^>]*>Shows each roll, one routine at a time<\/small><\/span><i class="switch"[^>]*aria-hidden="true"[^>]*><\/i><\/button><\/div><\/section><\/div>$/)
    const labelledby = tag.match(/aria-labelledby="([^"]+)"/)?.[1] ?? ''
    const describedby = tag.match(/aria-describedby="([^"]+)"/)?.[1] ?? ''
    expect(labelledby).not.toBe('')
    expect(describedby).not.toBe('')
    expect(row).toContain(`<b id="${labelledby}"`)
    expect(row).toContain(`<small id="${describedby}"`)
    expect(tag).toContain('aria-checked="false"')
    expect(switchTag(menuOf(await render(true, true)))).toContain('aria-checked="true"')
    expect(HINTS).toBe('Hints')
    expect(HINTS_NOTE).toBe('Shows each roll, one routine at a time')
  })

  it('takes no words of its own: they come from the text module', () => {
    const template = source.slice(source.indexOf('<template>'), source.lastIndexOf('</template>'))
    expect(template).not.toMatch(/Menu|How to play|Drag a row|Get every|Hints<|Shows each roll|Close/)
    for (const word of ['MENU', 'CLOSE_MENU', 'MENU_TITLE', 'MENU_LINES', 'HINTS', 'HINTS_NOTE']) {
      expect(source, word).toMatch(/import \{[^}]*\}\s*from '\.\.\/text'/)
      expect(source.match(/import \{([^}]*)\}\s*from '\.\.\/text'/)?.[1].split(',').map(s => s.trim()), word).toContain(word)
    }
  })

  it('is told whether it is open and the setting; it says what is pressed and leaves the state to the app', () => {
    expect(source).toMatch(/defineProps<\{\s*open:\s*boolean;\s*hints:\s*boolean;?\s*\}>/)
    expect(source).toMatch(/defineEmits<\{\s*menu:\s*\[\];\s*close:\s*\[\];\s*hints:\s*\[on:\s*boolean\];?\s*\}>/)
    expect(source).toMatch(/<div v-if="open" class="veil"/)
    expect(source).toMatch(/class="close"[^>]*@click="emit\('close'\)"/)
  })

  it('closes on a tap on the veil only if the press started there too, so a pull released over it doesn\'t', () => {
    expect(source).toMatch(/class="veil"[^>]*@pointerdown="press"[^>]*@click="tapOutside"/)
    expect(source).toMatch(/e\.target === e\.currentTarget/)
  })

  it('closes on a pull down of more than 80px by the grab bar or the head, following the finger', () => {
    expect(source).toMatch(/class="grab"[^>]*@pointerdown="start"/)
    expect(source).toMatch(/class="head"[^>]*@pointerdown="start"/)
    expect(source).toMatch(/>\s*80\b/)
    expect(source).toMatch(/translateY\(\$\{pull\}px\)/)
    expect(source).toMatch(/pulling:\s*pull !== null/)
    expect(source).toMatch(/window\.addEventListener\('pointerup'/)
    expect(source).not.toMatch(/setPointerCapture/)
  })

  it('on a tap says the new setting; turning Hints on closes it after 260 ms, turning it off keeps it open', () => {
    expect(source).toMatch(/emit\('hints',/)
    expect(source).toMatch(/setTimeout\(/)
    expect(source).toMatch(/\b260\b/)
    expect(source).toMatch(/clearTimeout\(/)
    expect(source).toMatch(/onBeforeUnmount\(/)
  })

  it('moves the focus to the switch when it opens, and back to the handle when it closes', () => {
    expect(source).toMatch(/ref="switchrow"/)
    expect(source).toMatch(/watch\(\s*\(\)\s*=>\s*props\.open/)
    expect(source).toMatch(/\(switchrow\.value \?\? closer\.value\)\?\.focus\(\)/) // the switch, or the ✕ while hints are off
    expect(source).toMatch(/handle\.value\??\.focus\(\)/)
    expect(source).toMatch(/flush:\s*'post'/)
    // closed any way: the timer, a pull and a swallowed click don't outlive it
    const watcher = source.slice(source.search(/watch\(\s*\(\)\s*=>\s*props\.open/))
    expect(watcher.slice(0, watcher.indexOf("flush: 'post'"))).toMatch(/swallow = false/)
  })

  it('is not a <dialog>: no showModal or ::backdrop (the keys own Esc)', () => {
    expect(source).not.toMatch(/<dialog|showModal|::backdrop/)
  })
})

describe('the menu\'s look', () => {
  it('dims the screen with a veil above everything, the sheet at its foot', () => {
    const veil = rule('.veil')
    expect(veil).toMatch(/position:\s*fixed/)
    expect(veil).toMatch(/inset:\s*0/)
    expect(veil).toMatch(/z-index:\s*20\b/)
    expect(veil).toMatch(/background:\s*rgba\(0,\s*0,\s*0,\s*0?\.6\)/)
    expect(veil).toMatch(/display:\s*grid/)
    expect(veil).toMatch(/place-items:\s*end center/)
    expect(veil).toMatch(/animation:\s*fade-in 0?\.24s ease-out/)
  })

  it('draws the sheet: full width up to 480px, the card colour, top corners 20px, sliding up', () => {
    const sheet = rule('.bsheet')
    expect(sheet).toMatch(/width:\s*100%/)
    expect(sheet).toMatch(/max-width:\s*480px/)
    expect(sheet).toMatch(/max-height:\s*88%/)
    expect(sheet).toMatch(/overflow:\s*auto/)
    expect(sheet).toMatch(/background:\s*var\(--card\)/)
    expect(sheet).toMatch(/border-radius:\s*20px 20px 0 0/)
    expect(sheet).toMatch(/padding:\s*8px 20px calc\(24px \+ env\(safe-area-inset-bottom, 0px\)\)/)
    expect(sheet).toMatch(/animation:\s*sheet-in 0?\.24s ease-out/)
    expect(sheet).toMatch(/transition:\s*transform 0?\.2s ease-out/)
    expect(rule('.bsheet.pulling')).toMatch(/transition:\s*none/)
    expect(source).toMatch(/@keyframes sheet-in\s*\{\s*from\s*\{\s*transform:\s*translateY\(24px\);\s*opacity:\s*0;?\s*\}\s*\}/)
    expect(source).toMatch(/@keyframes fade-in\s*\{\s*from\s*\{\s*opacity:\s*0;?\s*\}\s*\}/)
  })

  it('draws the grab bar, the head and the round 30px ✕ as the prototype', () => {
    const grab = rule('.grab')
    for (const re of [/width:\s*36px/, /height:\s*5px/, /border-radius:\s*3px/, /background:\s*var\(--fill-press\)/, /margin:\s*0 auto 10px/]) {
      expect(grab, String(re)).toMatch(re)
    }
    expect(rule('.grab, .head')).toMatch(/touch-action:\s*none/)
    expect(rule('.head')).toMatch(/display:\s*flex[\s\S]*align-items:\s*center/)
    expect(rule('h2')).toMatch(/flex:\s*1[\s\S]*margin:\s*0[\s\S]*font-size:\s*20px/)
    const close = rule('.close')
    for (const re of [/width:\s*30px/, /height:\s*30px/, /border-radius:\s*50%/, /background:\s*var\(--fill\)/, /color:\s*var\(--muted\)/]) {
      expect(close, String(re)).toMatch(re)
    }
  })

  it('lays out the body: the muted lines with the 52px goal cube under them, the switch on a black row', () => {
    expect(rule('.menubody')).toMatch(/display:\s*grid[\s\S]*gap:\s*16px[\s\S]*padding-top:\s*14px/)
    expect(rule('.goal')).toMatch(/display:\s*flex[\s\S]*flex-direction:\s*column[\s\S]*gap:\s*12px[\s\S]*align-items:\s*flex-start/)
    expect(rule('.goalcube')).toMatch(/width:\s*52px[\s\S]*height:\s*52px[\s\S]*flex:\s*none/)
    // 2026-12-10: the goal cube is centred across the sheet; the lines stay full width, as they were
    expect(rule('.goalcube')).toMatch(/align-self:\s*center/)
    expect(rule('.goal p')).not.toMatch(/align-self|text-align/)
    expect(rule('.goalcube')).not.toMatch(/margin/)
    expect(rule('.goalcube :deep(.u)')).toMatch(/border-radius:\s*8%/)
    expect(rule('.goal p')).toMatch(/margin:\s*0[\s\S]*color:\s*var\(--muted\)[\s\S]*text-wrap:\s*balance/)
    expect(rule('.switchrow')).toMatch(/width:\s*100%[\s\S]*display:\s*flex[\s\S]*padding:\s*12px 14px[\s\S]*border-radius:\s*14px[\s\S]*background:\s*var\(--bg\)/)
    expect(rule('.switch')).toMatch(/width:\s*51px[\s\S]*height:\s*31px[\s\S]*background:\s*var\(--fill-press\)/)
    expect(rule('[aria-checked="true"] .switch')).toMatch(/background:\s*var\(--green\)/)
    expect(rule('[aria-checked="true"] .switch::after')).toMatch(/transform:\s*translateX\(20px\)/)
  })

  it('shows at once with reduced motion', () => {
    const reduced = source.slice(source.indexOf('prefers-reduced-motion'))
    expect(source).toContain('prefers-reduced-motion')
    expect(reduced).toMatch(/\.veil,\s*\.bsheet\s*\{[^}]*animation:\s*none/)
    expect(reduced).toMatch(/\.switch,\s*\.switch::after\s*\{[^}]*transition:\s*none|\.bar,\s*\.switch,\s*\.switch::after\s*\{[^}]*transition:\s*none/)
  })
})

/*
 * Hints are off for now (2026-12-10): with `HINTS_ENABLED` false the menu has no Hints switch, the goal (the two lines
 * and the cube) is the last thing in it, and the focus goes to the ✕ on opening. The switch's code stays, behind the flag.
 * Spec: docs/milestones/03-menu-and-plainer-hints/02-menu-button-and-menu.md (its 2026-12-10 change).
 */
describe('hints off for now (2026-12-10)', () => {
  it('reads the one flag from src/flags.ts and shows the switch only when it is on', () => {
    expect(source.match(/import \{([^}]*)\}\s*from '\.\.\/flags'/)?.[1].split(',').map(x => x.trim())).toContain('HINTS_ENABLED')
    expect(source).toMatch(/<button v-if="HINTS_ENABLED" ref="switchrow"/)
  })

  it('has no Hints switch: the goal ends the menu', async () => {
    flags.HINTS_ENABLED = false
    const menu = menuOf(await render(true, true))
    expect(menu).toMatch(/<div class="menubody"[^>]*><div class="goal"/)
    expect(menu).not.toMatch(/role="switch"|class="switchrow"/)
    expect(menu).not.toContain(HINTS_NOTE)
    expect(menu).not.toMatch(/>Hints</)
    // the goal's cube, then the goal, the body, the sheet and the veil close (`<!---->` is the empty v-if's placeholder)
    expect(menu).toMatch(/<\/i><\/div><\/div>(<!---->)?<\/div><\/section><\/div>$/)
  })

  it('moves the focus to the ✕ on opening when there is no switch', () => {
    expect(source).toMatch(/ref="closer"/)
    expect(source).toMatch(/<button ref="closer" type="button" class="close"/)
    expect(source).toMatch(/\(switchrow\.value \?\? closer\.value\)\?\.focus\(\)/)
  })
})
