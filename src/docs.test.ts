import { describe, expect, it } from 'vitest'
import pkgSource from '../package.json?raw'
import lockSource from '../package-lock.json?raw'
import wranglerSource from '../wrangler.jsonc?raw'
import readme from '../README.md?raw'
import claude from '../CLAUDE.md?raw'
import spec from '../docs/spec.md?raw'
import plan from '../docs/plan.md?raw'
import log from '../docs/log.md?raw'
import analyticsDoc from '../docs/analytics.md?raw'
import scrambleTest from './components/ScrambleButton.test.ts?raw'
import nextTest from './components/NextButton.test.ts?raw'
import textSource from './text.ts?raw'
import { HINTS_NOTE, MENU_LINES, MENU_TITLE, STAGE_NAMES } from './text'

/*
 * The rename finished outside the screen (milestone 2, feature 11): the package is `tadaroll`, the deploy config is
 * as it was, and the README, CLAUDE.md and docs/spec.md describe Tadaroll, not the 3×3. Read through Vite's `?raw` and
 * `import.meta.glob`, so the test needs no node types. Spec: docs/milestones/02-tadaroll/11-name-deploy-and-docs.md.
 */

/** Markdown files at the repo root, by path relative to src/ ("../README.md"). */
const rootDocs = import.meta.glob<string>('../*.md', { query: '?raw', import: 'default', eager: true })
/** Every app file, to check the docs name them all. */
const appFiles = Object.keys(import.meta.glob('./{roll,composables,components}/*.{ts,vue}'))
  .filter(path => !path.endsWith('.test.ts'))
const base = (path: string) => path.split('/').pop()!.replace(/\.(ts|vue)$/, '')

/** A milestone's section of the plan, from its heading to the next one. */
const planSection = (n: number) => plan.split(/^## /m).find(s => s.startsWith(`${n}. `)) ?? ''

const current = { 'README.md': readme, 'CLAUDE.md': claude, 'docs/spec.md': spec }

/** A section of docs/spec.md, from its heading to the next one. */
const specSection = (name: string) => spec.split(/^## /m).find(s => s.startsWith(name)) ?? ''
/** The README paragraph (blank-line separated) that mentions `word`. */
const readmePara = (word: string) => readme.split(/\n\s*\n/).find(p => p.includes(word)) ?? ''
/** How many test files there are, to check the spec's count: the glob leaves out the file importing it, so add this one. */
const testFileCount = Object.keys(import.meta.glob('./**/*.test.ts')).length + 1

describe('the package', () => {
  it('is named tadaroll, in package.json and the lockfile', () => {
    expect(JSON.parse(pkgSource).name).toBe('tadaroll')
    const lock = JSON.parse(lockSource)
    expect(lock.name).toBe('tadaroll')
    expect(lock.packages[''].name).toBe('tadaroll')
  })

  it('deploys as before: wrangler.jsonc keeps the Cloudflare project and serves dist/', () => {
    const wrangler = JSON.parse(wranglerSource)
    expect(wrangler.name).toBe('cube')
    expect(wrangler.assets).toEqual({ directory: './dist' })
    expect(JSON.parse(pkgSource).scripts.deploy).toBe('npm run build && wrangler deploy')
  })
})

describe('the stale engine docs at the repo root', () => {
  it('are gone', () => {
    expect(Object.keys(rootDocs).filter(path => /engine/i.test(path))).toEqual([])
  })
})

describe('the current docs describe Tadaroll only', () => {
  for (const [name, text] of Object.entries(current)) {
    it(`${name} names no engine, drill, method, debug view or old title`, () => {
      for (const stale of [/flatcube/i, /\bdrills?\b/i, /beginner method/i, /\?debug/, /learning-full/, /boundaries\.test/,
        /npm link/, /\bTadacube\b/, /Practice sheet/i]) {
        expect(text, `${name}: ${stale}`).not.toMatch(stale)
      }
    })

    it(`${name} mentions the 3×3 only through its tag`, () => {
      expect(text.replaceAll('tadacube-3x3', ''), name).not.toMatch(/3\s*[×x]\s*3/i)
    })
  }
})

describe('README.md', () => {
  it('is titled Tadaroll and keeps the commands', () => {
    expect(readme).toMatch(/^# Tadaroll\s*$/m)
    for (const cmd of ['npm install', 'npm run dev', 'npm test', 'npm run build', 'npm run deploy']) {
      expect(readme, cmd).toContain(cmd)
    }
  })

  it('has no engine section, and its code layout names every app file', () => {
    expect(readme).not.toMatch(/^## The engine/m)
    expect(readme).toMatch(/^## Code layout/m)
    expect(appFiles.length).toBeGreaterThan(0)
    expect(appFiles.filter(path => !readme.includes(base(path))).map(base)).toEqual([])
  })
})

describe('README.md, as of the cleanup (2026-12-09)', () => {
  it('shows the frame only in step 2: "Whites on top" has none', () => {
    const hints = readmePara('frame')
    expect(hints).toMatch(/only in step 2/i)
    expect(hints).toContain('Whites on top')
    expect(hints).not.toMatch(/frame round the cubes it changes/)
  })

  // changed by milestone 3, feature 6: Esc opens and closes the menu, and the ? key is gone
  it('lists every key: Shift+arrow, ⌘Z / Ctrl+Z, N, Enter and Esc for the menu, and no ?', () => {
    const keys = readmePara('Shift+arrow')
    for (const key of ['Shift+arrow', '⌘Z', 'Ctrl+Z', 'Enter', 'Esc']) expect(keys, key).toContain(key)
    expect(keys).toMatch(/\bN\b/)
    expect(keys).toMatch(/Esc opens and closes the menu/)
    expect(keys).not.toContain('?')
  })
})

describe('CLAUDE.md', () => {
  it('opens on Tadaroll', () => {
    const opening = claude.split(/^## /m)[0]
    expect(opening).toMatch(/Tadaroll is /)
    expect(opening).toMatch(/2×2/)
  })

  it('names every module in src/roll/ and src/composables/', () => {
    const modules = appFiles.filter(path => /^\.\/(roll|composables)\//.test(path)).map(base)
    expect(modules.filter(name => !claude.includes(name))).toEqual([])
  })
})

describe('docs/spec.md', () => {
  it('has the sections, in order', () => {
    const headings = [...spec.matchAll(/^## (.+)$/gm)].map(m => m[1].trim())
    expect(headings).toEqual(['Purpose', 'Current features', 'Next up', 'Known bugs and limits', 'Out of scope'])
  })

  // "How to play" (the help sheet's title) became the menu and Esc in milestone 3, feature 6
  it('describes the game: the board, rolls, goal, Scramble, Hints, Next, the menu, keyboard, saving, analytics', () => {
    for (const word of ['Tadaroll', '2×2', 'roll', 'Scramble', 'Hints', 'Next', 'menu', 'Esc', 'Shift', 'localStorage',
      'Umami', 'docs/analytics.md']) {
      expect(spec, word).toContain(word)
    }
  })

  it('lists the known limits from the build', () => {
    const limits = spec.split(/^## /m).find(s => s.startsWith('Known bugs and limits')) ?? ''
    // the 390×667 fit is fixed (feature 8's change of 2026-12-09), so it is neither a limit nor a task
    expect(limits).not.toMatch(/390×667/)
    const next = spec.split(/^## /m).find(s => s.startsWith('Next up')) ?? ''
    expect(next).not.toMatch(/390×667/)
    // a mouse pull up no longer closes the help sheet (feature 7's change of 2026-12-09), so it is neither a limit nor a task
    expect(limits).not.toMatch(/mouse/i)
    expect(next).not.toMatch(/mouse/i)
  })

  it('keeps the ask-first items that still apply, with the title now Tadaroll', () => {
    const out = spec.split(/^## /m).find(s => s.startsWith('Out of scope')) ?? ''
    for (const item of ['wrangler.jsonc', 'dependencies', 'backend', '"Tadaroll"']) expect(out, item).toContain(item)
  })
})

describe('docs/spec.md, as of the cleanup (2026-12-09)', () => {
  it('says the frame shows only in step 2', () => {
    const hints = specSection('Current features').split('\n').find(line => line.startsWith('- Hints')) ?? ''
    expect(hints).toMatch(/only in step 2/i)
  })

  it('has no lint task in Next up (CLAUDE.md: don\'t invent one), numbered from 1, and keeps it a known limit', () => {
    const next = specSection('Next up')
    expect(next).not.toMatch(/lint/i)
    const numbers = [...next.matchAll(/^(\d+)\. /gm)].map(m => Number(m[1]))
    expect(numbers.length).toBeGreaterThan(0)
    expect(numbers).toEqual(numbers.map((_, i) => i + 1))
    expect(specSection('Known bugs and limits')).toContain('No lint step.')
  })

  it('counts the test files there are', () => {
    const line = specSection('Current features').split('\n').find(l => l.startsWith('- Unit tests')) ?? ''
    expect(line).toMatch(new RegExp(`\\b${testFileCount} files, \\d+ tests`))
  })
})

describe('the cleanup branch (2026-12-09)', () => {
  it('no longer says tests can\'t read style.css (style.test.ts does)', () => {
    for (const [name, text] of Object.entries({ 'ScrambleButton.test.ts': scrambleTest, 'NextButton.test.ts': nextTest })) {
      expect(text.replace(/\s+/g, ' '), name).not.toMatch(/tests can't read/)
    }
  })

  it('logs the whole branch in one line, PR #18', () => {
    const line = log.split('\n').find(l => l.includes('https://github.com/vikdoro/cube/pull/18')) ?? ''   // not "the top line": later PRs go above it
    for (const word of [/short screens/i, /help sheet/i, /Scramble/, /README|docs/]) expect(line, String(word)).toMatch(word)
    expect(log.split('\n').filter(line => line.includes('/pull/18')).length).toBe(1)
  })
})

describe('docs/plan.md', () => {
  it('marks milestone 2 done', () => {
    expect(planSection(2)).toMatch(/^Status: done$/m)
  })

  it('notes in milestone 1 that milestone 2 removed the opening', () => {
    expect(planSection(1)).toMatch(/removed (by|in) milestone 2/i)
  })
})

/*
 * The docs catch up with milestone 3 (feature 6): the menu instead of the ? and its help sheet, Esc for the menu, the
 * hint's progress as stage dots of one size, the tightening only up to 640px, the smaller short-screen limit feature 5
 * measured, milestone 3 done in the plan, and one log line for PR #19. It replaces the Safari-553px limit test above.
 * Spec: docs/milestones/03-menu-and-plainer-hints/06-docs.md.
 */
describe('milestone 3\'s docs (2026-12-10)', () => {
  /** A bullet of docs/spec.md's "Current features" (each is one line). */
  const feature = (test: (line: string) => boolean) =>
    specSection('Current features').split('\n').find(line => line.startsWith('- ') && test(line)) ?? ''

  // 2026-12-10: the menu is a sheet from the bottom again, headed "How to play" (GameMenu.vue), so those may be named
  it('README.md, CLAUDE.md and docs/spec.md name no ?, help sheet or box per roll as current', () => {
    for (const [name, text] of Object.entries(current)) {
      for (const stale of [/help sheet/i, /HelpSheet|BottomSheet/, /box(es)? per roll/i]) {
        expect(text, `${name}: ${stale}`).not.toMatch(stale)
      }
    }
    expect(spec).not.toMatch(/thin blue \?/)
  })

  // 2026-12-10: the bar is the logo cube and the 26px title; the menu moved to the handle at the bottom (GameMenu.vue)
  it('docs/spec.md: the top bar is the logo cube and the 26px title, with no menu in it', () => {
    const bar = feature(line => line.startsWith('- The top bar'))
    for (const word of [/solved cube/, /logo/, /"Tadaroll"/, /26\s*px/, /can't be selected/]) expect(bar, String(word)).toMatch(word)
    for (const stale of [/✕/, /thin blue lines/, /menu/i]) expect(bar, String(stale)).not.toMatch(stale)
    expect(spec).not.toMatch(/two thin blue lines/)
  })

  it('docs/spec.md: the handle at the bottom opens the menu, a sheet over a veil, as the code has it', () => {
    const menu = feature(line => line.startsWith('- The menu'))
    for (const word of [/handle/, /bottom edge/, /\?/, /a tap/, /pull up/, /sheet/, /veil/, /✕/, /pull down/, /Esc/,
      /goal cube/, /a moment later/, /first visit/, /isn't saved/, /focus/, /switch/, /can't be reached/,
      /back to the handle/, /reduced motion/,
      // 2026-12-10: hints are off for now, so the switch is hidden and the focus goes to the ✕; the goal cube is centred
      /off for now/, /focus moves to the ✕/, /goal cube centred under them/]) expect(menu, String(word)).toMatch(word)
    for (const text of [`"${MENU_TITLE}"`, MENU_LINES[0], MENU_LINES[1], HINTS_NOTE]) expect(menu, text).toContain(text)
  })

  it('docs/spec.md: Esc opens and closes the menu, the ? key does nothing, and only Esc acts while it is open', () => {
    const keys = feature(line => line.startsWith('- Keyboard'))
    expect(keys).toMatch(/Esc opens and closes the menu/)
    expect(keys).toContain('the `?` key does nothing')
    expect(keys).toMatch(/While the menu is open only Esc acts/)
    for (const key of ['Shift+arrow', '⌘Z / Ctrl+Z', 'Enter']) expect(keys, key).toContain(key)
    expect(keys).toMatch(/\bN\b/)
  })

  it('docs/spec.md: the hint\'s progress is stage dots of one size and the stage name, with no boxes', () => {
    const hints = feature(line => line.startsWith('- Hints'))
    expect(hints).toMatch(/dot per stage, all one size/)
    for (const name of Object.values(STAGE_NAMES)) expect(hints, name).toContain(name)
    expect(hints).toMatch(/takes it back/)
    expect(hints).toMatch(/arrow on the board/)
    expect(hints).not.toMatch(/\bbox/i)
  })

  // 2026-12-10: up to 700px again, so the stage name clears the handle at 390×667 (spec 05's change)
  it('docs/spec.md: the space under the board tightens up to 700px tall, not 640px', () => {
    const board = feature(line => /700\s*px/.test(line))
    expect(board).toMatch(/under the board/)
    expect(board).toMatch(/handle/)
    expect(spec).not.toMatch(/640\s*px/)
  })

  it('docs/spec.md: Next up has no milestone after 3, keeps the Cloudflare task and adds the unused CSS', () => {
    const next = specSection('Next up')
    expect(next).toMatch(/none after milestone 3/)
    expect(next).not.toMatch(/not started/)
    const items = next.split(/^\d+\. /m).slice(1)
    expect(items.length).toBe(2)
    expect(items[0]).toMatch(/Cloudflare/)
    for (const word of ['`.btn`', '`.chips`', '`.actions`', '`src/style.css`', 'unused']) expect(items[1], word).toContain(word)
  })

  // 2026-12-10: the handle overlaps the progress under about 636px (accepted by Viktor), merged with the 535px cut-off
  it('docs/spec.md: one short-screen limit: the handle over the progress under about 636px, the name cut off under 535px', () => {
    const limits = specSection('Known bugs and limits')
    const short = limits.split(/^- /m).filter(item => /636\s*px|535\s*px/.test(item))
    expect(short.length).toBe(1)
    for (const word of [/636\s*px/, /Hints/, /handle/, /overlaps/, /dots/, /stage name/, /accepted/, /2026-12-10/,
      /535\s*px/, /390×500/, /18\s*px/, /cut off/, /shrink/, /Viktor/]) expect(short[0], String(word)).toMatch(word)
    for (const stale of [/553/, /(?<!\d)35\s*px/, /\bboxes\b/, /iPhone SE/, /640\s*px/]) {
      expect(limits, String(stale)).not.toMatch(stale)
    }
  })

  // 2026-12-10: the menu moved from the bar to the handle at the bottom (GameMenu.vue)
  it('README.md: Hints are off for now, TopBar is the logo and the title, GameMenu the handle and the menu', () => {
    // 2026-12-10: hints are off for now, behind one flag
    expect(readmePara('frame')).toMatch(/off for now/)
    expect(readmePara('frame')).toContain('`HINTS_ENABLED`')
    expect(readmePara('frame')).not.toMatch(/\(on in the menu\)/)
    const row = readme.split('\n').find(line => line.includes('`src/components/TopBar.vue`')) ?? ''
    expect(row).toMatch(/title/)
    expect(row).not.toMatch(/menu|\?/i)
    const menu = readme.split('\n').find(line => line.includes('`src/components/GameMenu.vue`')) ?? ''
    expect(menu).toMatch(/handle/)
    expect(menu).toMatch(/menu/)
  })

  it('CLAUDE.md lists every component', () => {
    const components = appFiles.filter(path => path.startsWith('./components/')).map(base)
    expect(components.filter(name => !claude.includes(name))).toEqual([])
  })

  it('docs/analytics.md: no help sheet, and opening the menu is not tracked', () => {
    expect(analyticsDoc).not.toMatch(/help.sheet/i)
    const notTracked = analyticsDoc.split('\n').find(line => line.startsWith('- Tracking single rolls')) ?? ''
    expect(notTracked).toMatch(/menu/)
  })

  it('docs/plan.md: milestone 3 is done, with what the build settled (2026-12-10)', () => {
    const three = planSection(3)
    expect(three).toMatch(/^Status: done$/m)
    const settled = three.split(/^Settled in the build \(2026-12-10\):$/m)[1] ?? ''
    for (const word of [/inert/, /<dialog>/, /TopBar\.vue/, /Hints switch/, /[Ff]ocus/, /fades/, /640\s*px/, /56\s*px/]) {
      expect(settled, String(word)).toMatch(word)
    }
    expect(three).toContain('Features: `docs/milestones/03-menu-and-plainer-hints/README.md`.')
  })

  it('docs/log.md: one line for the whole PR #19, dated 2026-12-10', () => {
    const top = log.split('\n').find(line => line.includes('https://github.com/vikdoro/cube/pull/19')) ?? ''   // PR #20 goes above it
    expect(top.startsWith('- 2026-12-10: ')).toBe(true)
    expect(top.endsWith('([PR #19](https://github.com/vikdoro/cube/pull/19))')).toBe(true)
    for (const word of [/planned and built/, /menu/, /sheet/, /Esc/, /dots of one size/, /640\s*px/, /docs/]) {
      expect(top, String(word)).toMatch(word)
    }
    expect(log.split('\n').filter(line => line.includes('/pull/19')).length).toBe(1)
  })
})

/*
 * The docs catch up with the handle and the logo (2026-12-10, after milestone 3): the title is 26px with a small solved
 * cube before it, the menu opens from a handle near the bottom as a sheet (GameMenu.vue), the tightening is back up to
 * 700px, and under about 636px the handle overlaps the hint's progress (accepted). The plan gets a dated note, the log
 * one line for PR #20. Spec: docs/milestones/03-menu-and-plainer-hints/06-docs.md (its 2026-12-10 change).
 */
describe('the handle and the logo\'s docs (2026-12-10)', () => {
  it('docs/plan.md: milestone 3 notes what changed after it, pointing at PR #20, and keeps its history', () => {
    const three = planSection(3)
    const note = three.split(/\n\s*\n/).find(p => p.startsWith('Changed after the milestone (2026-12-10')) ?? ''
    for (const word of [/handle/, /bottom/, /sheet/, /`GameMenu\.vue`/, /logo/, /26\s*px/, /700\s*px/, /636\s*px/]) {
      expect(note, String(word)).toMatch(word)
    }
    expect(note).toContain('[PR #20](https://github.com/vikdoro/cube/pull/20)')
    expect(three.indexOf(note)).toBeLessThan(three.indexOf('Features: '))
    expect(three).toMatch(/two thin blue lines top right/)   // the "What the player sees" history stays
  })

  it('docs/log.md: one line for PR #20, dated 2026-12-10, at the top', () => {
    const top = log.split('\n').find(line => line.startsWith('- ')) ?? ''
    expect(top.startsWith('- 2026-12-10: ')).toBe(true)
    expect(top.endsWith('([PR #20](https://github.com/vikdoro/cube/pull/20))')).toBe(true)
    for (const word of [/handle/, /sheet/, /logo/, /26\s*px/, /700\s*px/, /636\s*px/, /docs/]) {
      expect(top, String(word)).toMatch(word)
    }
    expect(log.split('\n').filter(line => line.includes('/pull/20')).length).toBe(1)
  })

  it('src/text.ts: MENU\'s comment names the handle, not a button', () => {
    const lines = textSource.split('\n')
    const at = lines.findIndex(line => line.startsWith('export const MENU ='))
    const doc = lines[at - 1] ?? ''
    expect(doc).toMatch(/^\/\*\*.*\*\/$/)
    expect(doc).toMatch(/handle/)
    expect(doc).not.toMatch(/button/)
  })
})

/*
 * Hints are off for now (2026-12-10): one flag, `HINTS_ENABLED` in src/flags.ts. The docs say so where they describe
 * hints, the menu and the save, and name the flag's file. Spec: docs/milestones/03-menu-and-plainer-hints/02-menu-button-and-menu.md.
 */
describe('hints off for now in the docs (2026-12-10)', () => {
  const feature = (start: string) => specSection('Current features').split('\n').find(line => line.startsWith(start)) ?? ''

  it('docs/spec.md: the Hints line says they are off for now, by which flag, and how to turn them back on', () => {
    const hints = feature('- Hints')
    for (const word of [/off for now/, /`HINTS_ENABLED`/, /`src\/flags\.ts`/, /`true`/, /saved Hints on loads off/]) {
      expect(hints, String(word)).toMatch(word)
    }
  })

  it('docs/spec.md: the save loads a saved Hints on as off while hints are off', () => {
    expect(feature('- Saving')).toMatch(/saved Hints on loads off/)
  })

  it('README.md and CLAUDE.md name src/flags.ts', () => {
    expect(readme).toMatch(/`src\/flags\.ts`/)
    expect(claude).toMatch(/`src\/flags\.ts`/)
  })
})
