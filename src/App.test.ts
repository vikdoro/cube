import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import appSource from './App.vue?raw'
import indexHtml from '../index.html?raw'
import { centre } from './roll/geometry'
import { firstGame, newGame, roll, type Game } from './roll/model'
import { ROLL_KEY, VERSION } from './roll/save'
import { SCRAMBLE, TITLE } from './text'

/*
 * The app rendered to a string (there is no DOM test environment): the Roll board has taken over the screen from the
 * 3×3, loaded from the save. The drag and the save are tested in their own modules.
 */

const saved = roll(roll(firstGame(), 'r0+'), 'c1+')

afterEach(() => { vi.unstubAllGlobals() })

async function render(game: Game = saved) {
  const items: Record<string, string> = { [ROLL_KEY]: JSON.stringify({ v: VERSION, game, hints: false }) }
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (k in items ? items[k] : null),
    setItem: (k: string, v: string) => { items[k] = String(v) },
    removeItem: (k: string) => { delete items[k] },
  })
  // a fresh copy of the app, so the shared game (`useRoll`) loads this render's save
  vi.resetModules()
  const { default: App } = await import('./App.vue')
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

describe('Scramble once solved (feature 6)', () => {
  // solved by the last roll
  const solvedGame = roll(newGame(['r1-']), 'r1+')
  /** The markup from `.under` to the end. */
  const under = (html: string) => html.slice(html.indexOf('class="under"'))

  it('shows the Scramble button under the board when the board is solved', async () => {
    const html = await render(solvedGame)
    const below = under(html)
    expect(below).toMatch(/^class="under"[^>]*><div class="row"[^>]*><span class="mid"[^>]*><button[^>]*class="[^"]*\bpill\b/)
    expect(below).toContain(`<span>${SCRAMBLE}</span></button>`)
    expect(html.match(/<button/g)).toHaveLength(1)
  })

  it('shows it for a board solved without a roll too', async () => {
    expect(await render(newGame([]))).toContain(`<span>${SCRAMBLE}</span>`)
  })

  it('has no button at all while the board is not solved, but keeps the row it sits in', async () => {
    const html = await render()
    expect(html).not.toContain('<button')
    expect(html).not.toContain(SCRAMBLE)
    expect(under(html)).toMatch(/^class="under"[^>]*><div class="row"[^>]*><span class="mid"[^>]*>/)
  })

  it('wires the button to the game: shown from the solved check, a press scrambles, fading in and out', () => {
    expect(appSource).toContain('ScrambleButton')
    expect(appSource).toMatch(/\bsolved\(/)
    expect(appSource).toMatch(/@click="scramble"/)
    expect(appSource).toMatch(/<Transition\b[^>]*name="fade"/)
    expect(appSource).toMatch(/\.fade-enter-active,\s*\.fade-leave-active\s*\{[^}]*transition:\s*opacity 0?\.2s/)
    expect(appSource).toMatch(/\.fade-enter-from,\s*\.fade-leave-to\s*\{[^}]*opacity:\s*0/)
    expect(appSource).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.fade-enter-active,\s*\.fade-leave-active\s*\{[^}]*transition:\s*none/)
  })

  it('lays the row out as the prototype\'s, so Next (feature 8) can share the slot', () => {
    expect(appSource).toMatch(/\.row\s*\{[^}]*min-height:\s*72px[^}]*display:\s*grid[^}]*justify-content:\s*center[^}]*align-items:\s*center/)
    expect(appSource).toMatch(/\.mid\s*\{[^}]*display:\s*grid/)
    expect(appSource).toMatch(/\.mid\s*>\s*\*\s*\{[^}]*grid-area:\s*1\s*\/\s*1[^}]*justify-self:\s*center/)
  })
})
