import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import appSource from './App.vue?raw'
import rollSource from './composables/useRoll.ts?raw'
import saveSource from './roll/save.ts?raw'
import indexHtml from '../index.html?raw'
import { arrowPath, centre, frameBox } from './roll/geometry'
import { framed, nextRoll, planRoll, progress } from './roll/hints'
import { firstGame, newGame, roll, type Game } from './roll/model'
import { ROLL_KEY, VERSION } from './roll/save'
import { MENU, NEXT_LABEL, SCRAMBLE, STAGE_NAMES, TITLE } from './text'

/*
 * The app rendered to a string (there is no DOM test environment): the Roll board has taken over the screen from the
 * 3×3, loaded from the save. The drag and the save are tested in their own modules.
 */

const saved = roll(roll(firstGame(), 'r0+'), 'c1+')

// Hints are off for now (`HINTS_ENABLED` in src/flags.ts, 2026-12-10). The hint's code stays, so it is tested with the
// flag on; "hints off for now" turns it off. The mock outlives `vi.resetModules`, so each render reads it.
const flags = vi.hoisted(() => ({ HINTS_ENABLED: true }))
vi.mock('./flags', () => flags)
/** src/flags.ts as written, not mocked. */
const flagSource = import.meta.glob<string>('./flags.ts', { query: '?raw', import: 'default', eager: true })['./flags.ts'] ?? ''

afterEach(() => { vi.unstubAllGlobals(); flags.HINTS_ENABLED = true })

/** The markup of the stage, the board and what hangs under it, without the top bar or the menu. */
const stageOf = (html: string) => html.slice(html.indexOf('class="stage"'), html.indexOf('</main>'))

async function render(game: Game = saved, hints = false) {
  const items: Record<string, string> = { [ROLL_KEY]: JSON.stringify({ v: VERSION, game, hints }) }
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
    expect(html).not.toMatch(/Practice|Scramble|class="opening"|class="stack"/)
    expect(stageOf(html)).not.toContain('<svg')
    expect(appSource).not.toMatch(/flatcube|CubeOpening|useOpening|usePlayer|useSheets|attachKeyboard|(?<!Help)Sheet\.vue|UndoButton|HintButton|MoveBadge/)
    expect(appSource).toContain('useRoll')
  })

  it('centres the board the prototype\'s way, so what hangs under it never moves it', () => {
    expect(appSource).toMatch(/\.stage\s*\{[^}]*justify-content:\s*center/)
    expect(appSource).toMatch(/\.boardwrap\s*\{[^}]*position:\s*relative/)
    expect(appSource).toMatch(/\.under\s*\{[^}]*position:\s*absolute[^}]*top:\s*100%/)
  })

  // Measured in milestone 3, feature 5 (docs/milestones/03-menu-and-plainer-hints/05-short-screens-again.md): in
  // Safari on an iPhone SE (390×553) the name is cut off without the tightening, and has 9px under it with the 56px
  // row. Since the handle at the bottom (2026-12-10) the tall spacing puts the name on it at 390×667, so the rule
  // applies up to 700px again; below about 636px the handle overlaps the name (accepted).
  it('tightens the space under the board up to 700px, so the stage name clears the handle, never the board', () => {
    expect(appSource).toMatch(/\.stage\s*\{[^}]*padding-bottom:\s*56px/)
    expect(appSource).toMatch(/\.boardwrap :deep\(\.board\)\s*\{\s*width:\s*min\(96%,\s*100cqh\)/)
    expect(appSource).toMatch(/\.under\s*\{[^}]*padding-top:\s*24px/)
    expect(appSource).toMatch(/\.row\s*\{[^}]*min-height:\s*72px/)
    expect(appSource).not.toContain('640px')
    const short = appSource.indexOf('@media (max-height: 700px)')
    expect(short).toBeGreaterThan(-1)
    expect(short).toBeGreaterThan(appSource.indexOf('@media (prefers-reduced-motion'))
    // the last rule in the style, so it outranks the rules above it
    const block = appSource.slice(short, appSource.indexOf('</style>'))
    expect(block).toMatch(/\.under\s*\{\s*padding-top:\s*12px;?\s*\}/)
    expect(block).toMatch(/\.row\s*\{\s*min-height:\s*56px;?\s*\}/)
    expect(block.match(/\{/g)).toHaveLength(3)
    expect(block).not.toMatch(/board|stage|cq[hw]/)
    // the comment right above it says why: the handle at 390×667, and Safari's 553px on an iPhone SE
    const why = appSource.slice(appSource.lastIndexOf('/*', short), short)
    expect(why).toMatch(/553/)
    expect(why).toMatch(/Safari/)
    expect(why).toMatch(/667/)
    expect(why).toMatch(/handle/)
  })
})

describe('Scramble once solved (feature 6)', () => {
  // solved by the last roll
  const solvedGame = roll(newGame(['r1-']), 'r1+')
  /** The markup from `.under` to the end of the stage. */
  const under = (html: string) => html.slice(html.indexOf('class="under"'), html.indexOf('</main>'))

  it('shows the Scramble button under the board when the board is solved', async () => {
    const html = await render(solvedGame)
    const below = under(html)
    expect(below).toMatch(/^class="under"[^>]*><div class="row"[^>]*><span class="mid"[^>]*><button[^>]*class="[^"]*\bpill\b/)
    expect(below).toContain(`<span>${SCRAMBLE}</span></button>`)
    expect(stageOf(html).match(/<button/g)).toHaveLength(1)
  })

  it('shows it for a board solved without a roll too', async () => {
    expect(await render(newGame([]))).toContain(`<span>${SCRAMBLE}</span>`)
  })

  it('has no button at all while the board is not solved, but keeps the row it sits in', async () => {
    const html = await render()
    expect(stageOf(html)).not.toContain('<button')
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

// 2026-12-10: the lines top right and the takeover became the handle at the bottom and a sheet (GameMenu.vue)
describe('the menu (milestone 3, feature 2)', () => {
  it('has no button in the top bar, and the handle after the stage: "Menu", not expanded', async () => {
    const html = await render()
    const bar = html.slice(html.indexOf('<header'), html.indexOf('</header>'))
    expect(bar).not.toMatch(/<button|class="burger"/)
    const after = html.slice(html.indexOf('</main>'))
    const tag = after.match(/<button[^>]*class="pull"[^>]*>/)?.[0] ?? ''
    expect(tag).toContain(`aria-label="${MENU}"`)
    expect(tag).toContain('aria-expanded="false"')
    expect(html).not.toContain('How to play and hints') // the ?'s label, gone with it
  })

  it('is closed on load, with nothing made inert and no veil or sheet', async () => {
    for (const hints of [false, true]) {
      const html = await render(saved, hints)
      expect(html).not.toMatch(/class="takeover"|class="veil"|class="bsheet"|role="dialog"|<dialog|\binert\b/)
      expect(html).not.toContain('How to play') // the menu's heading shows only while it is open
    }
  })

  it('wires the handle, its menu and the switch to the game after the stage, the stage inert behind the menu', () => {
    expect(appSource).not.toMatch(/HelpSheet|\bhelp\b/)
    expect(appSource).toMatch(/import GameMenu from '\.\/components\/GameMenu\.vue'/)
    expect(appSource).toMatch(/const menu = ref\(false\)/)
    expect(appSource).toMatch(/<TopBar \/>/)
    expect(appSource).toMatch(/<main class="stage" :inert="menu">/)
    expect(appSource).toMatch(/<\/main>\s*<GameMenu :open="menu" :hints="hints" @menu="menu = !menu" @close="menu = false" @hints="setHints" \/>\s*<\/div>\s*<\/template>/)
    expect(appSource).toMatch(/\bsetHints\b[^\n]*= useRoll\(\)|= useRoll\(\)[^\n]*\bsetHints\b/)
  })

  it('never saves whether the menu is open', () => {
    expect(rollSource).not.toMatch(/\bmenu\b/i)
    expect(saveSource).not.toMatch(/\bmenu\b/i)
  })
})

describe('the hint on the board (feature 8)', () => {
  /** The markup from `.under` to the end of the stage. */
  const under = (html: string) => html.slice(html.indexOf('class="under"'), html.indexOf('</main>'))
  const guideOf = (html: string) => stageOf(html).match(/<svg[^>]*class="guide"[\s\S]*?<\/svg>/)?.[0] ?? ''
  const solvedGame = roll(newGame(['r1-']), 'r1+')
  // the first scramble with its step 1 rolls made: every white on top, so a routine runs and its cubes are framed
  const whiteUp = planRoll(firstGame())!.steps.reduce((g, s) => roll(g, s.move), firstGame())

  it('with Hints on, shows the arrow for the next roll on the board (no frame while whites go on top)', async () => {
    const h = planRoll(saved)!
    expect(h.routines).toBeNull()
    const guide = guideOf(await render(saved, true))
    expect(guide).toContain(`d="${arrowPath(nextRoll(h)!)}"`)
    expect(guide).not.toContain('<rect')
  })

  it('frames the cubes the current routine changes, where they are now', async () => {
    const h = planRoll(whiteUp)!
    const cells = framed(h, whiteUp)
    expect(cells.length).toBeGreaterThan(0)
    const guide = guideOf(await render(whiteUp, true))
    const xs = [...guide.matchAll(/<rect[^>]*\sx="([-\d.]+)"[^>]*\sy="([-\d.]+)"/g)].map(m => [Number(m[1]), Number(m[2])])
    expect(xs).toHaveLength(cells.length)
    xs.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(frameBox(cells[i]).x, 3)
      expect(y).toBeCloseTo(frameBox(cells[i]).y, 3)
    })
    expect(guide).toContain(`d="${arrowPath(nextRoll(h)!)}"`)
  })

  it('shows Next in the middle slot under the board, and the progress (dots, no boxes) under its row', async () => {
    const below = under(await render(saved, true))
    expect(below).toMatch(new RegExp(`^class="under"[^>]*><div class="row"[^>]*><span class="mid"[^>]*>(?:<!---->)*<button[^>]*aria-label="${NEXT_LABEL}"`))
    expect(below.match(/<button/g)).toHaveLength(1)
    expect(below).not.toContain(SCRAMBLE)
    const quiet = below.slice(below.indexOf('class="quiet"'))
    expect(below.indexOf('class="quiet"')).toBeGreaterThan(below.indexOf('</span></div>'))
    expect(quiet).toContain(STAGE_NAMES[progress(planRoll(saved)!).kind])
    expect([...quiet.matchAll(/<i\b/g)]).toHaveLength(progress(planRoll(saved)!).stages)
    expect(quiet).not.toMatch(/<span\b|class="segs"/)
  })

  it('names the routine while one runs', async () => {
    const below = under(await render(whiteUp, true))
    expect(below).toContain(STAGE_NAMES[planRoll(whiteUp)!.routines![0].kind])
  })

  it('with Hints on and the board solved: Scramble, and no arrow, frame, Next or progress', async () => {
    const html = await render(solvedGame, true)
    expect(under(html)).toContain(`<span>${SCRAMBLE}</span>`)
    expect(stageOf(html).match(/<button/g)).toHaveLength(1)
    expect(html).not.toContain(NEXT_LABEL)
    expect(stageOf(html)).not.toContain('<svg class="guide"')
    expect(stageOf(html)).not.toMatch(/class="guide"|class="quiet"/)
  })

  it('with Hints off: no arrow, frame, Next or progress', async () => {
    for (const game of [saved, whiteUp]) {
      const html = await render(game, false)
      expect(stageOf(html)).not.toMatch(/class="guide"|class="quiet"|<button/)
      expect(html).not.toContain(NEXT_LABEL)
    }
  })

  it('wires the hint from the shared game: the board draws it, Next makes it, both fade like Scramble', () => {
    expect(appSource).toMatch(/import NextButton from '\.\/components\/NextButton\.vue'/)
    expect(appSource).toMatch(/import HintProgress from '\.\/components\/HintProgress\.vue'/)
    expect(appSource).toMatch(/\bhint\b[^\n]*= useRoll\(\)/)
    expect(appSource).toMatch(/\bnext\b[^\n]*= useRoll\(\)/)
    expect(appSource).toMatch(/<RollBoard\b[^>]*:arrow="[^"]+"[^>]*:frame="[^"]+"/)
    expect(appSource).toMatch(/<Transition name="fade"><NextButton v-if="hint" @click="next" \/><\/Transition>/)
    expect(appSource).toMatch(/<Transition name="fade"><HintProgress v-if="\w+" :progress="\w+" \/><\/Transition>/)
  })
})

/*
 * Hints are off for now (2026-12-10): one flag turns them off, so no arrow, frame, Next or progress shows, even with
 * Hints saved on. Spec: docs/milestones/03-menu-and-plainer-hints/02-menu-button-and-menu.md (its 2026-12-10 change).
 */
describe('hints off for now (2026-12-10)', () => {
  const under = (html: string) => html.slice(html.indexOf('class="under"'), html.indexOf('</main>'))

  it('are turned off by one flag, HINTS_ENABLED in src/flags.ts, set to false', () => {
    expect(flagSource).toMatch(/^export const HINTS_ENABLED = false$/m)
    expect(flagSource.match(/export /g)).toHaveLength(1)
  })

  it('show no arrow, frame, Next or progress, even with Hints saved on', async () => {
    flags.HINTS_ENABLED = false
    const html = await render(saved, true)
    expect(stageOf(html)).not.toMatch(/class="guide"|class="quiet"|<button/)
    expect(html).not.toContain(NEXT_LABEL)
    expect(under(html)).not.toMatch(/<i\b/)
  })
})

describe('the keyboard (feature 9)', () => {
  it('shows no outline when the page loads: only once a key is used', async () => {
    const html = await render(saved, true)
    expect(html).not.toContain('class="sel"')
  })

  it('wires the keys to the shared game and the menu, listening only while mounted', () => {
    expect(appSource).toMatch(/import \{ createKeys \} from '\.\/composables\/useKeys'/)
    expect(appSource).toMatch(/createKeys\([^\n]*\bmenu\)/)
    expect(appSource).toMatch(/onMounted\([\s\S]*\.attach\(\)|onMounted\([\s\S]*\battach\(\)/)
    expect(appSource).toMatch(/onBeforeUnmount\(/)
    expect(appSource).toMatch(/<RollBoard\b[^>]*:selected="[^"]+"/)
  })

  it('says in its keys list that Esc opens and closes the menu, and no longer `?` (milestone 3, feature 3)', () => {
    const top = appSource.split('</script>')[0]
    expect(top).toMatch(/Esc opens and closes the menu/)
    expect(top).not.toMatch(/\? opens/)
  })

  it('adds no Undo button: ⌘Z / Ctrl+Z is the only way to step back', async () => {
    const html = await render(roll(saved, 'r0+'))
    expect(html).not.toMatch(/Undo|Step back/i)
    expect(appSource).not.toMatch(/stepBack\(\)|@click="stepBack"/)
  })
})
