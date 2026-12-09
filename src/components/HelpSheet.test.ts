import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './HelpSheet.vue?raw'
import { sideColours, SIDES } from '../roll/geometry'
import { SOLVED } from '../roll/model'
import { CLOSE, HELP_TEXT, HELP_TITLE, HINTS, HINTS_NOTE } from '../text'
import HelpSheet from './HelpSheet.vue'

/*
 * The help sheet rendered to a string (there is no DOM test environment): "How to play", the goal cube, the one line
 * and the Hints switch, on the bottom sheet. What a tap does is read from the source; the timing is checked by eye.
 * Spec: docs/milestones/02-tadaroll/07-help-sheet.md.
 */

const render = (hints = false, open = false) =>
  renderToString(createSSRApp({ render: () => h(HelpSheet, { open, hints }) }))

/** The sides of a cube's markup, in order: class and background colour. */
const sidesOf = (html: string) =>
  [...html.matchAll(/<i class="([a-z])"[^>]*style="background-color:\s*([^;"]+);?"[^>]*><\/i>/g)].map(m => [m[1], m[2].trim()])

describe('the help sheet', () => {
  it('is the bottom sheet titled "How to play", with its ✕', async () => {
    const html = await render()
    expect(html).toMatch(/^<dialog[^>]*class="[^"]*\bsheet\b/)
    expect(html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1].trim()).toBe(HELP_TITLE)
    expect(html).toContain(`aria-label="${CLOSE}"`)
    expect(source).toMatch(/<BottomSheet\b/)
    expect(source).toContain('HELP_TITLE')
  })

  it('shows the goal cube, solved and 52px, then the one line', async () => {
    const html = await render()
    const goal = html.slice(html.indexOf('class="goal"'))
    expect(goal).toMatch(/^class="goal"[^>]*><div[^>]*class="[^"]*\bbox\b/)
    const cube = goal.slice(0, goal.indexOf('<p'))
    expect(cube).toContain('aria-hidden="true"')
    expect(sidesOf(cube)).toEqual(SIDES.map(s => [s, sideColours(SOLVED)[s]]))
    expect(goal).toMatch(new RegExp(`</div><p[^>]*>${HELP_TEXT.replace(/\./g, '\\.')}</p></div>`))
    expect(source).toMatch(/<RollCube\b[^>]*:way="SOLVED"/)
    expect(source).toMatch(/\.goal\s*\{[^}]*display:\s*flex[^}]*gap:\s*12px[^}]*align-items:\s*center/)
    expect(source).toMatch(/\.goalcube\s*\{[^}]*width:\s*52px[^}]*height:\s*52px[^}]*flex:\s*none/)
  })

  it('has the Hints switch after the goal, a button with the word and the line under it', async () => {
    const html = await render()
    const after = html.slice(html.indexOf('class="goal"'))
    const tag = after.match(/<button[^>]*>/)?.[0] ?? ''
    expect(tag).toContain('type="button"')
    expect(tag).toMatch(/class="switchrow"/)
    expect(tag).toContain('role="switch"')
    const row = after.slice(after.indexOf(tag))
    expect(row).toMatch(new RegExp(`^<button[^>]*><span[^>]*><b[^>]*>${HINTS}</b><small[^>]*>${HINTS_NOTE}</small></span><i class="switch"[^>]*></i></button>`))
    expect(source).toMatch(/HINTS_NOTE/)
  })

  it('names the switch "Hints" and describes it with the line under it', async () => {
    const html = await render()
    const tag = html.match(/<button[^>]*role="switch"[^>]*>/)?.[0] ?? ''
    const labelledby = tag.match(/aria-labelledby="([^"]+)"/)?.[1]
    const describedby = tag.match(/aria-describedby="([^"]+)"/)?.[1]
    expect(labelledby).toBeTruthy()
    expect(describedby).toBeTruthy()
    expect(html).toMatch(new RegExp(`<b id="${labelledby}"[^>]*>${HINTS}</b>`))
    expect(html).toMatch(new RegExp(`<small id="${describedby}"[^>]*>${HINTS_NOTE}</small>`))
  })

  it('shows the setting it is given: off, or on', async () => {
    expect((await render(false)).match(/<button[^>]*role="switch"[^>]*>/)?.[0]).toContain('aria-checked="false"')
    expect((await render(true)).match(/<button[^>]*role="switch"[^>]*>/)?.[0]).toContain('aria-checked="true"')
  })

  it('takes no words of its own: they come from the text module', () => {
    const template = source.slice(source.indexOf('<template>'), source.lastIndexOf('</template>'))
    expect(template).not.toMatch(/How to play|Drag a row|Hints<|Shows each roll|Close/)
  })

  it('on a tap says the new setting; turning Hints on closes it after 260 ms, turning it off keeps it open', () => {
    expect(source).toMatch(/defineEmits<\{\s*close:\s*\[\];\s*hints:\s*\[on:\s*boolean\]\s*\}>/)
    expect(source).toMatch(/emit\('hints',/)
    expect(source).toMatch(/setTimeout\(/)
    expect(source).toMatch(/\b260\b/)
    expect(source).toMatch(/clearTimeout\(/)
    expect(source).toMatch(/@close="emit\('close'\)"|@close="close"/)
  })

  it('draws the switch as the prototype\'s: grey off, green on, the knob moved over', () => {
    expect(source).toMatch(/\.switchrow\s*\{[^}]*width:\s*100%[^}]*display:\s*flex[^}]*padding:\s*12px 14px[^}]*border-radius:\s*14px[^}]*background:\s*var\(--bg\)/)
    expect(source).toMatch(/\.switch\s*\{[^}]*width:\s*51px[^}]*height:\s*31px[^}]*border-radius:\s*16px[^}]*background:\s*var\(--fill-press\)/)
    expect(source).toMatch(/\.switch::after\s*\{[^}]*width:\s*27px[^}]*height:\s*27px[^}]*border-radius:\s*50%[^}]*background:\s*#fff/)
    expect(source).toMatch(/\[aria-checked="true"\] \.switch\s*\{[^}]*background:\s*var\(--green\)/)
    expect(source).toMatch(/\[aria-checked="true"\] \.switch::after\s*\{[^}]*transform:\s*translateX\(20px\)/)
    expect(source).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.switch,\s*\.switch::after\s*\{[^}]*transition:\s*none/)
  })
})
