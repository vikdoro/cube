import { describe, expect, it } from 'vitest'
import pkgSource from '../package.json?raw'
import lockSource from '../package-lock.json?raw'
import wranglerSource from '../wrangler.jsonc?raw'
import readme from '../README.md?raw'
import claude from '../CLAUDE.md?raw'
import spec from '../docs/spec.md?raw'
import plan from '../docs/plan.md?raw'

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

  it('describes the game: the board, rolls, goal, Scramble, Hints, Next, help sheet, keyboard, saving, analytics', () => {
    for (const word of ['Tadaroll', '2×2', 'roll', 'Scramble', 'Hints', 'Next', 'How to play', 'Shift', 'localStorage',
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

describe('docs/plan.md', () => {
  it('marks milestone 2 done', () => {
    expect(planSection(2)).toMatch(/^Status: done$/m)
  })

  it('notes in milestone 1 that milestone 2 removed the opening', () => {
    expect(planSection(1)).toMatch(/removed (by|in) milestone 2/i)
  })
})
