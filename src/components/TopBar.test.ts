import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import source from './TopBar.vue?raw'
import { TITLE } from '../text'
import TopBar from './TopBar.vue'

/*
 * The top bar rendered to a string (there is no DOM test environment). Tadaroll's bar is the title alone; the ? comes
 * in feature 7. The 3×3's logo, Practice and Scramble and the opening's typing title are gone from it.
 */

const render = () => renderToString(createSSRApp(TopBar))

describe('the top bar', () => {
  it('is the title "Tadaroll", from the text module', async () => {
    expect(TITLE).toBe('Tadaroll')
    const html = await render()
    expect(html).toMatch(/^<header class="nav"/)
    expect(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim()).toBe(TITLE)
    expect(source).toContain('TITLE')
  })

  it('has nothing else in it yet', async () => {
    const html = await render()
    expect(html).not.toContain('<button')
    expect(html).not.toMatch(/Practice|Scramble|Tadacube/)
  })

  it('knows nothing of the 3×3 or the opening', () => {
    expect(source).not.toMatch(/flatcube|useOpening|usePlayer|usePractice|useSheets|board'/)
  })

  it('keeps the prototype\'s title: 26px bold', () => {
    expect(source).toMatch(/font-size:\s*26px/)
    expect(source).toMatch(/font-weight:\s*700/)
  })
})
