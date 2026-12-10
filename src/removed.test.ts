import { describe, expect, it } from 'vitest'
import appSource from './App.vue?raw'
import mainSource from './main.ts?raw'
import analyticsSource from './analytics.ts?raw'
import pkgSource from '../package.json?raw'
import lockSource from '../package-lock.json?raw'
import tsconfigSource from '../tsconfig.app.json?raw'
import css from './style.css?raw'
import readme from '../README.md?raw'
import claude from '../CLAUDE.md?raw'

/*
 * The 3×3 is gone (milestone 2, feature 5; the last 3×3 version is the tag `tadacube-3x3`): no `flatcube`, no drills,
 * no method hint, no opening, no `?debug`, no drill events. Read through Vite's `?raw` and `import.meta.glob`, so the
 * test needs no node types. Spec: docs/milestones/02-tadaroll/05-remove-the-3x3.md.
 */

/** Every .ts and .vue file under src/, by path relative to src/ ("./App.vue"), with its text. */
const files = import.meta.glob<string>('./**/*.{ts,vue}', { query: '?raw', import: 'default', eager: true })
const isTest = (path: string) => path.endsWith('.test.ts')
const sources = Object.entries(files).filter(([path]) => !isTest(path))

const importsOf = (code: string) =>
  [...code.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(m => m[1])

describe('the flatcube dependency', () => {
  it('is gone from package.json', () => {
    const pkg = JSON.parse(pkgSource)
    for (const deps of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
      expect(Object.keys(pkg[deps] ?? {}), deps).not.toContain('flatcube')
    }
    expect(pkg.dependencies).toHaveProperty('vue')
  })

  it('is gone from the lockfile', () => {
    const lock = JSON.parse(lockSource)
    expect(Object.keys(lock.packages[''].dependencies ?? {})).not.toContain('flatcube')
    expect(lock.packages).not.toHaveProperty(['node_modules/flatcube'])
    expect(lockSource).not.toMatch(/flatcube/)
  })

  it('is imported by no file, test or not', () => {
    const offenders = Object.entries(files).flatMap(([path, code]) =>
      importsOf(code).filter(spec => /flatcube/.test(spec)).map(spec => `${path} → ${spec}`))
    expect(offenders).toEqual([])
  })

  it('is not named in any source file', () => {
    expect(sources.filter(([, code]) => /flatcube/.test(code)).map(([path]) => path)).toEqual([])
  })
})

describe('the 3×3\'s files', () => {
  const gone = [
    // the board, the drills and the method hint
    './board.ts', './storage.ts',
    // the opening
    './opening.ts', './opening.test.ts', './openingSkip.ts', './openingSkip.test.ts',
    './composables/useOpening.ts', './composables/useOpening.test.ts', './components/CubeOpening.vue',
    // app state for the 3×3
    './composables/useMethod.ts', './composables/usePlayer.ts', './composables/usePractice.ts', './composables/useSheets.ts',
    // its controls and sheets
    './components/DrillDoneSheet.vue', './components/DrillIntroSheet.vue', './components/HintButton.vue',
    './components/MoveBadge.vue', './components/PracticeSheet.vue', './components/StartOverSheet.vue',
    './components/UndoButton.vue',
    // the test that guarded the engine's boundary
    './boundaries.test.ts',
  ]

  it('are deleted', () => {
    expect(gone.filter(path => path in files)).toEqual([])
  })

  it('leave no drill in src/cube/', () => {
    expect(Object.keys(files).filter(path => path.startsWith('./cube/'))).toEqual([])
  })

  it('leave nothing importing them', () => {
    const names = /(^|\/)(cube|board|storage|opening|openingSkip|useOpening|CubeOpening|useMethod|usePlayer|usePractice|useSheets|DrillDoneSheet|DrillIntroSheet|HintButton|MoveBadge|PracticeSheet|StartOverSheet|UndoButton)(\.ts|\.vue)?$/
    const offenders = Object.entries(files).flatMap(([path, code]) =>
      importsOf(code).filter(spec => spec.startsWith('.') && (names.test(spec) || /(^|\/)cube\//.test(spec))).map(spec => `${path} → ${spec}`))
    expect(offenders).toEqual([])
  })

  it('keep Tadaroll\'s own', () => {
    for (const kept of ['./App.vue', './main.ts', './analytics.ts', './text.ts',
      './components/TopBar.vue', './components/RollBoard.vue', './components/RollCube.vue', './composables/useRoll.ts',
      './roll/model.ts', './roll/hints.ts', './roll/save.ts', './roll/geometry.ts', './roll/drag.ts']) {
      expect(files, kept).toHaveProperty([kept])
    }
  })

  it('leave no exclusion for deleted tests in the type check', () => {
    expect(tsconfigSource).not.toMatch(/boundaries\.test|opening\.test/)
  })
})

describe('the app', () => {
  it('has no opening: the board shows at once', () => {
    const offenders = sources
      .filter(([, code]) => /CubeOpening|useOpening|openingSkip|\bOPENING\b|['"][^'"]*\/opening['"]/.test(code))
      .map(([path]) => path)
    expect(offenders).toEqual([])
    expect(mainSource).not.toMatch(/opening|unfold/i)
    expect(appSource).toContain('<RollBoard')
  })

  it('has no ?debug', () => {
    expect(sources.filter(([, code]) => /\bdebug\b/i.test(code)).map(([path]) => path)).toEqual([])
  })

  it('sends none of the 3×3\'s events, and keeps track, Umami and the visit', () => {
    const offenders = sources
      .filter(([, code]) => /drill-start|drill-done|drill-quit|track\(\s*['"]hint['"]/.test(code))
      .map(([path]) => path)
    expect(offenders).toEqual([])
    expect(analyticsSource).toMatch(/export function track\(/)
    expect(analyticsSource).toMatch(/export function startAnalytics\(/)
    expect(analyticsSource).toMatch(/export const visit = createVisit\(/)
    expect(mainSource).toMatch(/startAnalytics\(\)/)
  })
})


/*
 * The ? and its sheet are gone (milestone 3, feature 4): the menu in the top bar replaced the help sheet and the bottom
 * sheet it was built on, with its pull down. Spec: docs/milestones/03-menu-and-plainer-hints/04-remove-the-sheet.md.
 * Since 2026-12-10 the menu is a sheet from the bottom again, with a pull down (GameMenu.vue), so the words "sheet" and
 * "pull down" are allowed; the old files, `showModal` and `::backdrop` stay gone.
 */
describe('the sheet', () => {
  const gone = ['./components/HelpSheet.vue', './components/HelpSheet.test.ts',
    './components/BottomSheet.vue', './components/BottomSheet.test.ts']
  /** A file's text without the spec paths it cites (`07-help-sheet.md` is history, not a sheet). */
  const withoutSpecs = (code: string) => code.replace(/[\w./-]+\.md\b/g, '')

  it('is deleted: the help sheet, the bottom sheet and their tests', () => {
    expect(gone.filter(path => path in files)).toEqual([])
  })

  it('leaves nothing importing it, test or not', () => {
    const offenders = Object.entries(files).flatMap(([path, code]) =>
      importsOf(code).filter(spec => /(^|\/)(HelpSheet|BottomSheet)(\.vue)?$/.test(spec)).map(spec => `${path} → ${spec}`))
    expect(offenders).toEqual([])
  })

  it('is named in no source file, comments included, and nothing opens a modal', () => {
    const offenders = sources
      .filter(([, code]) => /HelpSheet|BottomSheet|showModal|::backdrop/i.test(withoutSpecs(code)))
      .map(([path]) => path)
    expect(offenders).toEqual([])
  })

  it('leaves no sheet styles in style.css', () => {
    expect(css).toContain('.roundbtn') // read, not emptied
    expect(css).not.toMatch(/\.sheet\b|\bsheet\b/i)
  })

  it('keeps the menu, the goal cube it draws and the switch\'s words', () => {
    for (const kept of ['./components/GameMenu.vue', './components/RollCube.vue']) expect(files, kept).toHaveProperty([kept])
    expect(files['./components/GameMenu.vue']).toMatch(/\bHINTS\b[\s\S]*\bHINTS_NOTE\b/)
  })

  it('is no longer named in the code layout of the README or CLAUDE.md', () => {
    for (const [name, text] of Object.entries({ 'README.md': readme, 'CLAUDE.md': claude })) {
      expect(text, name).not.toMatch(/HelpSheet|BottomSheet/)
    }
  })
})
