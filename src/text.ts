// The player-facing words, in one place.
/** The app's name: the top bar and the page title. */
export const TITLE = 'Tadaroll'
/** What the board is, for a screen reader. */
export const BOARD_LABEL = 'Four cubes. Drag a row or column to roll it.'
/** The button that deals a new scramble once the board is solved. */
export const SCRAMBLE = 'Scramble'
/** The handle's name for a screen reader (it opens the menu). */
export const MENU = 'Menu'
/** The menu's ✕. */
export const CLOSE_MENU = 'Close menu'
/** The menu's heading. */
export const MENU_TITLE = 'How to play'
/** The menu's two lines, under the goal cube. */
export const MENU_LINES: readonly [string, string] = ['Swipe either a row or column to make the cubes roll.', 'Goal: get all cubes to look like this one.']
/** The Hints switch, and the line under it. */
export const HINTS = 'Hints'
export const HINTS_NOTE = 'Shows each roll, one routine at a time'
/** Next, for a screen reader (feature 8). */
export const NEXT_LABEL = 'Make the next roll'
/** The hint's stage names, under the stage dots (feature 8). */
export const STAGE_NAMES: Readonly<Record<'white' | 'half' | 'quarter', string>> = { white: 'Whites on top', half: 'Half spin', quarter: 'Quarter spins' }
/** The stage dots, for a screen reader (feature 8). */
export const hintStage = (n: number, of: number): string => `Stage ${n} of ${of}`
