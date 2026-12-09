import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './BottomSheet.vue?raw'
import { CLOSE } from '../text'
import BottomSheet from './BottomSheet.vue'

/*
 * The bottom sheet rendered to a string (there is no DOM test environment). Kept from the 3×3 app for the help sheet
 * (feature 7), which adds the pull down to close and takes the ✕'s name from the text module. Opening, Escape and a
 * tap outside are the browser's <dialog>; how they feel is checked by eye.
 * Spec: docs/milestones/02-tadaroll/07-help-sheet.md.
 */

const render = () => renderToString(createSSRApp({
  render: () => h(BottomSheet, { open: false, title: 'A title' }, { default: () => h('p', 'Inside') }),
}))

describe('the bottom sheet', () => {
  it('is a <dialog> named by its title, with the grab, the title, the ✕ and the content in order', async () => {
    const html = await render()
    const tag = html.match(/^<dialog[^>]*>/)?.[0] ?? ''
    expect(tag).toMatch(/class="sheet"/)
    const id = tag.match(/aria-labelledby="([^"]+)"/)?.[1]
    expect(html).toMatch(new RegExp(`<h2 id="${id}"[^>]*>A title</h2>`))
    expect(html).toMatch(/class="grab"[\s\S]*class="head"[\s\S]*<h2[\s\S]*<button[^>]*class="close"[\s\S]*<p>Inside<\/p>/)
    expect(tag).not.toMatch(/\sopen\b/)
  })

  it('names the ✕ from the text module', async () => {
    const html = await render()
    expect(html.match(/<button[^>]*class="close"[^>]*>/)?.[0]).toContain(`aria-label="${CLOSE}"`)
    expect(source).toContain('CLOSE')
    expect(source).not.toMatch(/aria-label="Close"/)
  })

  it('still closes on the ✕, a tap outside and Escape (the dialog\'s own close)', () => {
    expect(source).toMatch(/showModal\(\)/)
    expect(source).toMatch(/@close="onClose"/)
    expect(source).toMatch(/e\.target === dialog\.value/)
    expect(source).toMatch(/@click="emit\('close'\)"/)
  })

  it('closes when pulled down by its top more than 80px, following the finger and springing back otherwise', () => {
    expect(source).toMatch(/class="grab"[^>]*@pointerdown=/)
    expect(source).toMatch(/class="head"[^>]*@pointerdown=/)
    expect(source).toMatch(/> 80\b/)
    expect(source).toMatch(/translateY\(/)
    expect(source).toMatch(/pointerup/)
    expect(source).toMatch(/pointercancel/)
    expect(source).toMatch(/removeEventListener/)
    expect(source).toMatch(/\.grab,\s*\.head\s*\{[^}]*touch-action:\s*none/)
    expect(source).toMatch(/\.sheet\s*\{[^}]*transition:\s*transform \.2s ease-out/)
    expect(source).toMatch(/\.sheet\.pulling\s*\{[^}]*transition:\s*none/)
  })

  // With a mouse, a pull that ends off the sheet (a pull up, over the dimmed board) makes the browser send a click to
  // the <dialog> itself, the common ancestor of where the press and the release were; that looked like a tap outside.
  it('closes on a tap outside only when the press started outside too, so a pull up does nothing', () => {
    expect(source).toMatch(/<dialog[^>]*@pointerdown="onPress"/)
    expect(source).toMatch(/function onPress\(e: PointerEvent\)\s*\{[^}]*pressedOutside = e\.target === dialog\.value/)
    expect(source).toMatch(/function onClick\(e: MouseEvent\)\s*\{[^}]*pressedOutside && e\.target === dialog\.value[^}]*emit\('close'\)/)
    expect(source).toMatch(/Math\.max\(0, e\.clientY - startY\)/)
  })
})
