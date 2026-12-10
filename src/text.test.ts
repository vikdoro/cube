import { describe, expect, it } from 'vitest'
import source from './text.ts?raw'
import * as text from './text'

/*
 * The player-facing words. Only Tadaroll's are left: the 3×3's drill names, level names, done titles and step labels
 * went with the 3×3 (milestone 2, feature 5).
 */

describe('the words', () => {
  it('name the app and say what the board is', () => {
    expect(text.TITLE).toBe('Tadaroll')
    expect(text.BOARD_LABEL).toBe('Four cubes. Drag a row or column to roll it.')
  })

  it('give the Hints switch its words (feature 7; the menu has it now)', () => {
    expect(text.HINTS).toBe('Hints')
    expect(text.HINTS_NOTE).toBe('Shows each roll, one routine at a time')
  })

  it('keep none of the ? and its sheet (milestone 3, feature 4): the menu has its own', () => {
    for (const gone of ['HELP_LABEL', 'HELP_TITLE', 'HELP_TEXT', 'CLOSE']) expect(text, gone).not.toHaveProperty(gone)
    expect(source).not.toMatch(/\bsheet\b|\bhelp\b/i)
  })

  it('give the menu its heading (2026-12-10: the menu is a sheet from the bottom again)', () => {
    expect((text as Record<string, unknown>).MENU_TITLE).toBe('How to play')
  })

  it('give the menu its words (milestone 3, feature 2): the button, and the two lines', () => {
    const t = text as Record<string, unknown>
    expect(t.MENU).toBe('Menu')
    expect(t.CLOSE_MENU).toBe('Close menu')
    expect(t.MENU_LINES).toEqual(['Swipe either a row or column to make the cubes roll.', 'Goal: get all cubes to look like this one.'])
  })

  it('give the hint on the board its words (feature 8): plain words, no move letters', () => {
    expect(text.NEXT_LABEL).toBe('Make the next roll')
    expect(text.STAGE_NAMES).toEqual({ white: 'Whites on top', half: 'Half spin', quarter: 'Quarter spins' })
    expect(text.hintStage(2, 4)).toBe('Stage 2 of 4')
  })

  it('keep no words for the boxes per roll (milestone 3, feature 1)', () => {
    for (const gone of ['hintRoll', 'rollArrow']) expect(text, gone).not.toHaveProperty(gone)
    expect(source).not.toMatch(/Roll \$\{|[→←↑↓]/)
  })

  it('keep none of the 3×3\'s', () => {
    for (const gone of ['plural', 'levelName', 'drillTitle', 'doneTitle', 'stageLabel']) {
      expect(text, gone).not.toHaveProperty(gone)
    }
    expect(source).not.toMatch(/petal|drill|lily|full scramble|Solved in/i)
  })

  it('import nothing', () => {
    expect(source).not.toMatch(/^\s*import\b/m)
  })
})
