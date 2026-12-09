import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import boardSource from './RollBoard.vue?raw'
import cubeSource from './RollCube.vue?raw'
import { centre, CUBE_WIDTH, sideColours, SIDES, slides } from '../roll/geometry'
import { firstGame, home, SOLVED, type Board } from '../roll/model'
import { BOARD_LABEL } from '../text'
import RollBoard from './RollBoard.vue'
import RollCube from './RollCube.vue'

/*
 * The board and its cubes rendered to a string (there is no DOM test environment). The drag itself is
 * `src/roll/drag.ts`, tested on its own; here the markup, where each cube sits and its colours.
 */

const renderBoard = (board: Board, extra: Record<string, unknown> = {}) =>
  renderToString(createSSRApp({ render: () => h(RollBoard, { board, ...extra }) }))
const renderCube = (way: string) => renderToString(createSSRApp({ render: () => h(RollCube, { way }) }))

/** The sides of a cube's markup, in order: class and background colour. */
const sidesOf = (html: string) =>
  [...html.matchAll(/<i class="([a-z])"[^>]*style="background-color:\s*([^;"]+);?"[^>]*><\/i>/g)].map(m => [m[1], m[2].trim()])

/** Each cube on the board: its number, the opening tag's style, and the markup up to the next cube. */
function cubes(html: string) {
  const parts = html.split(/(?=<div[^>]*data-p=")/).slice(1)
  return parts.map(part => {
    const tag = part.match(/^<div[^>]*>/)![0]
    const num = (k: string) => Number(tag.match(new RegExp(`${k}:\\s*(-?[\\d.]+)%`))?.[1])
    return { p: Number(tag.match(/data-p="(\d)"/)![1]), tag, left: num('left'), top: num('top'), width: num('width'), height: num('height'), sides: sidesOf(part) }
  })
}

describe('one cube', () => {
  it('is a bevel box with its top, far, near, left and right sides painted', async () => {
    const html = await renderCube(SOLVED)
    expect(html).toMatch(/^<div class="[^"]*\bbox\b/)
    expect(sidesOf(html)).toEqual(SIDES.map(s => [s, sideColours(SOLVED)[s]]))
  })

  it('paints the way up it is given', async () => {
    const way = firstGame().rot[2]
    expect(sidesOf(await renderCube(way))).toEqual(SIDES.map(s => [s, sideColours(way)[s]]))
  })

  it('has its bevel look from the prototype', () => {
    expect(cubeSource).toMatch(/clip-path:\s*polygon\(6% 4%, 94% 4%, 72% 25%, 28% 25%\)/)
    expect(cubeSource).toMatch(/inset:\s*27%/)
  })
})

describe('the board', () => {
  it('is a group named for a screen reader', async () => {
    const html = await renderBoard(home())
    expect(html).toMatch(/^<div[^>]*class="[^"]*\bboard\b/)
    expect(html).toContain('role="group"')
    expect(html).toContain(`aria-label="${BOARD_LABEL}"`)
  })

  it('draws the four cubes, each at the centre of its cell, 47.3% wide', async () => {
    const b = firstGame()
    const got = cubes(await renderBoard(b))
    expect(got.map(c => c.p)).toEqual([0, 1, 2, 3])
    for (const c of got) {
      expect(c.tag, `cube ${c.p}`).toMatch(/class="[^"]*\bpc\b/)
      expect({ left: c.left, top: c.top }, `cube ${c.p}`).toEqual({ left: centre(b.at[c.p]).x, top: centre(b.at[c.p]).y })
      expect([c.width, c.height]).toEqual([CUBE_WIDTH, CUBE_WIDTH])
      expect(c.sides, `cube ${c.p}`).toEqual(SIDES.map(s => [s, sideColours(b.rot[c.p])[s]]))
    }
  })

  it('keeps each cube by its number, so a roll moves it rather than repainting another', async () => {
    const b = firstGame()
    const moved = { ...b, at: [b.at[1], b.at[0], b.at[2], b.at[3]] }
    const got = cubes(await renderBoard(moved))
    expect(got.map(c => ({ left: c.left, top: c.top }))).toEqual(moved.at.map(cell => ({ left: centre(cell).x, top: centre(cell).y })))
  })

  it('draws no copy sliding out when rendered with a slide already noted', async () => {
    const html = await renderBoard(home(), { slides: slides(home(), 'r0+') })
    expect(cubes(html)).toHaveLength(4)
  })

  it('takes the drag from the pure module and stops the page from scrolling under it', () => {
    expect(boardSource).toMatch(/import \{[^}]*\bdragTo\b[^}]*\} from '..\/roll\/drag'/)
    expect(boardSource).toMatch(/import \{[^}]*\bstartDrag\b[^}]*\} from '..\/roll\/drag'/)
    expect(boardSource).toContain('setPointerCapture')
    expect(boardSource).toMatch(/touch-action:\s*none/)
    expect(boardSource).toMatch(/emit\('roll'/)
  })
})
