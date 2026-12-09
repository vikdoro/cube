import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import boardSource from './RollBoard.vue?raw'
import cubeSource from './RollCube.vue?raw'
import { arrowPath, centre, CUBE_WIDTH, frameBox, selBox, sideColours, SIDES, slides } from '../roll/geometry'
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
    const num = (k: string) => Number([...tag.matchAll(/([\w-]+):\s*(-?[\d.]+)%/g)].find(m => m[1] === k)?.[2])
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

describe('the hint on the board (feature 8)', () => {
  /** The guide's markup: the <svg class="guide"> and what is in it, or '' when there is none. */
  const guideOf = (html: string) => html.match(/<svg[^>]*class="guide"[\s\S]*?<\/svg>/)?.[0] ?? ''
  const num = (tag: string, k: string) => Number([...tag.matchAll(/\s([\w-]+)="([-\d.]+)"/g)].find(m => m[1] === k)?.[2])

  it('draws nothing over the cubes without an arrow or a frame', async () => {
    for (const extra of [{}, { arrow: null, frame: [] }]) {
      const html = await renderBoard(firstGame(), extra)
      expect(html).not.toContain('<svg')
      expect(cubes(html)).toHaveLength(4)
    }
  })

  it('draws the arrow over the board, after the cubes, out of the way of the finger and a screen reader', async () => {
    const html = await renderBoard(firstGame(), { arrow: 'r0+', frame: [] })
    const guide = guideOf(html)
    const tag = guide.match(/^<svg[^>]*>/)![0]
    expect(tag).toContain('viewBox="0 0 100 100"')
    expect(tag).toContain('aria-hidden="true"')
    expect(html.indexOf(guide)).toBeGreaterThan(html.lastIndexOf('data-p="3"'))
    expect(guide).not.toContain('<rect')
    expect(boardSource).toMatch(/\.guide\s*\{[^}]*position:\s*absolute[^}]*inset:\s*0[^}]*pointer-events:\s*none/)
  })

  it('draws the arrow as the prototype does: a black under-stroke, then the blue line on top', async () => {
    for (const id of ['r0+', 'c1-', 'r1-', 'c0+'] as const) {
      const guide = guideOf(await renderBoard(firstGame(), { arrow: id }))
      const paths = [...guide.matchAll(/<path([^>]*)>/g)].map(m => m[1])
      expect(paths, id).toHaveLength(2)
      for (const p of paths) {
        expect(p).toContain(`d="${arrowPath(id)}"`)
        expect(p).toContain('fill="none"')
        expect(p).toContain('stroke-linecap="round"')
        expect(p).toContain('stroke-linejoin="round"')
      }
      expect(paths[0]).toContain('stroke="#000"')
      expect(num(paths[0], 'stroke-width')).toBe(5.5)
      expect(paths[1]).toContain('stroke="var(--accent)"')
      expect(num(paths[1], 'stroke-width')).toBe(2.6)
    }
  })

  it('draws a thin blue frame round each cell it is given, under the arrow', async () => {
    const guide = guideOf(await renderBoard(firstGame(), { arrow: 'c1-', frame: [3, 1] }))
    const rects = [...guide.matchAll(/<rect([^>]*)>/g)].map(m => m[1])
    expect(rects).toHaveLength(2)
    rects.forEach((r, i) => {
      const box = frameBox([3, 1][i])
      expect(num(r, 'x')).toBeCloseTo(box.x, 3)
      expect(num(r, 'y')).toBeCloseTo(box.y, 3)
      expect(num(r, 'width')).toBeCloseTo(box.size, 3)
      expect(num(r, 'height')).toBeCloseTo(box.size, 3)
      expect(num(r, 'rx')).toBeCloseTo(box.r, 3)
      expect(r).toContain('fill="none"')
      expect(r).toContain('stroke="var(--accent)"')
      expect(num(r, 'stroke-width')).toBe(1.4)
    })
    expect(guide.lastIndexOf('<rect')).toBeLessThan(guide.indexOf('<path'))
  })

  it('leaves every cube as it is: no dimming, no grey', async () => {
    const plain = await renderBoard(firstGame())
    const hinted = await renderBoard(firstGame(), { arrow: 'c1-', frame: [1, 3] })
    expect(cubes(hinted).map(c => c.tag)).toEqual(cubes(plain).map(c => c.tag))
    expect(hinted).not.toMatch(/\b(still|dim)\b|grayscale|opacity/)
    expect(boardSource).not.toMatch(/['".]still\b|\bdim\b|grayscale|opacity/)
  })
})

describe('the keyboard\'s outline (feature 9)', () => {
  const guideOf = (html: string) => html.match(/<svg[^>]*class="guide"[\s\S]*?<\/svg>/)?.[0] ?? ''
  const num = (tag: string, k: string) => Number([...tag.matchAll(/\s([\w-]+)="([-\d.]+)"/g)].find(m => m[1] === k)?.[2])
  const selOf = (guide: string) => [...guide.matchAll(/<rect([^>]*class="sel"[^>]*)>/g)].map(m => m[1])

  it('draws nothing while there is no selected cell (hidden)', async () => {
    for (const extra of [{}, { selected: null }]) {
      const html = await renderBoard(firstGame(), extra)
      expect(html).not.toContain('<svg')
      expect(html).not.toContain('class="sel"')
    }
  })

  it('draws a thin white outline round the selected cell, over the board and out of the way of the finger', async () => {
    for (const cell of [0, 1, 2, 3]) {
      const html = await renderBoard(firstGame(), { selected: cell })
      const guide = guideOf(html)
      expect(guide, String(cell)).not.toBe('')
      expect(html.indexOf(guide)).toBeGreaterThan(html.lastIndexOf('data-p="3"'))
      const rects = selOf(guide)
      expect(rects).toHaveLength(1)
      const box = selBox(cell), r = rects[0]
      expect(num(r, 'x')).toBeCloseTo(box.x, 3)
      expect(num(r, 'y')).toBeCloseTo(box.y, 3)
      expect(num(r, 'width')).toBeCloseTo(box.size, 3)
      expect(num(r, 'height')).toBeCloseTo(box.size, 3)
      expect(num(r, 'rx')).toBeCloseTo(box.r, 3)
      expect(r).toContain('fill="none"')
      expect(r).toContain('stroke="var(--fg)"')
      expect(num(r, 'stroke-width')).toBe(0.8)
      expect(guide).not.toContain('<path')
    }
  })

  it('draws it with the hint: after the frame, under the arrow, both as before', async () => {
    const withSel = guideOf(await renderBoard(firstGame(), { arrow: 'c1-', frame: [1, 3], selected: 3 }))
    const without = guideOf(await renderBoard(firstGame(), { arrow: 'c1-', frame: [1, 3] }))
    expect(withSel.replace(/<rect[^>]*class="sel"[^>]*>(<\/rect>)?/, '')).toBe(without)
    const sel = withSel.indexOf('class="sel"')
    expect(sel).toBeGreaterThan(withSel.lastIndexOf('stroke="var(--accent)" stroke-width="1.4"'))
    expect(sel).toBeLessThan(withSel.indexOf('<path'))
  })

  it('leaves the cubes as they are', async () => {
    const plain = await renderBoard(firstGame())
    const sel = await renderBoard(firstGame(), { selected: 2 })
    expect(cubes(sel).map(c => c.tag)).toEqual(cubes(plain).map(c => c.tag))
  })
})

describe('the outline\'s one-item v-for says why (feature 9)', () => {
  it('has a comment right before the rect saying a v-if would leave a placeholder', () => {
    const m = boardSource.match(/\/>\s*<!--((?:(?!-->)[^])*)-->\s*<rect\s+v-for="c in selected == null \? \[\] : \[selected\]"/)
    expect(m, 'no comment right before the outline\'s rect').not.toBeNull()
    expect(m![1]).toContain('v-if')
    expect(m![1]).toContain('placeholder')
  })
})
