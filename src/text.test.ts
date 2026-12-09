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
