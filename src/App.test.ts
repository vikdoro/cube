import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import appSource from './App.vue?raw'
import indexHtml from '../index.html?raw'
import { centre } from './roll/geometry'
import { firstGame, roll } from './roll/model'
import { ROLL_KEY, VERSION } from './roll/save'
import { TITLE } from './text'
import App from './App.vue'

/*
 * The app rendered to a string (there is no DOM test environment): the Roll board has taken over the screen from the
 * 3×3, loaded from the save. The drag and the save are tested in their own modules.
 */

const saved = roll(roll(firstGame(), 'r0+'), 'c1+')

afterEach(() => { vi.unstubAllGlobals() })

async function render() {
  const items: Record<string, string> = { [ROLL_KEY]: JSON.stringify({ v: VERSION, game: saved, hints: false }) }
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (k in items ? items[k] : null),
    setItem: (k: string, v: string) => { items[k] = String(v) },
    removeItem: (k: string) => { delete items[k] },
  })
  return renderToString(createSSRApp(App))
}

describe('the app', () => {
  it('is named Tadaroll in the top bar and the page title', async () => {
    const html = await render()
    expect(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim()).toBe(TITLE)
    expect(indexHtml).toContain(`<title>${TITLE}</title>`)
    expect(indexHtml).not.toContain('Tadacube')
  })

  it('shows the Roll board from the save, in the stage under the title, with room hung under it', async () => {
    const html = await render()
    const stage = html.slice(html.indexOf('class="stage'))
    expect(stage).toMatch(/class="boardwrap"[\s\S]*class="[^"]*\bboard\b[\s\S]*class="under"/)
    const cubes = [...html.matchAll(/<div[^>]*data-p="(\d)"[^>]*style="([^"]*)"/g)]
    expect(cubes.map(m => Number(m[1]))).toEqual([0, 1, 2, 3])
    for (const [, p, style] of cubes) {
      const { x, y } = centre(saved.at[Number(p)])
      expect(style).toMatch(new RegExp(`left:\\s*${x}%`))
      expect(style).toMatch(new RegExp(`top:\\s*${y}%`))
    }
  })

  it('no longer shows the 3×3, its buttons or the opening', async () => {
    const html = await render()
    expect(html).not.toMatch(/Practice|Scramble|class="opening"|class="stack"|<svg/)
    expect(appSource).not.toMatch(/flatcube|CubeOpening|useOpening|usePlayer|useSheets|attachKeyboard|Sheet\.vue|UndoButton|HintButton|MoveBadge/)
    expect(appSource).toContain('useRoll')
  })

  it('centres the board the prototype\'s way, so what hangs under it never moves it', () => {
    expect(appSource).toMatch(/\.stage\s*\{[^}]*justify-content:\s*center/)
    expect(appSource).toMatch(/\.boardwrap\s*\{[^}]*position:\s*relative/)
    expect(appSource).toMatch(/\.under\s*\{[^}]*position:\s*absolute[^}]*top:\s*100%/)
  })
})
