import { describe, expect, it } from 'vitest'
import css from './style.css?raw'

/*
 * The shared styles, read as text (`vitest.config.ts` lets `style.css` through; Vitest empties other CSS). The blue
 * Scramble pill darkens while pressed: `.roundbtn.go` set its background after `.roundbtn:active` at the same
 * specificity, so the pressed shade never showed. Next (`.roundbtn`, no `.go`) keeps `--fill-press`.
 * Spec: docs/milestones/02-tadaroll/06-scramble-once-solved.md.
 */

/** Every top-level rule starting with `.roundbtn`, selector and body, in file order. */
const roundRules = css.split('\n').filter(line => line.startsWith('.roundbtn'))
const rule = (selector: string) => roundRules.find(line => line.startsWith(`${selector} {`)) ?? ''

describe('round buttons', () => {
  it('can be read (style.css is not emptied)', () => {
    expect(css).toContain('.roundbtn')
  })

  it('darken the blue pill while pressed, from the accent', () => {
    expect(rule('.roundbtn.go:active')).toBe(
      '.roundbtn.go:active { background: color-mix(in srgb, var(--accent) 80%, #000); }')
  })

  it('keep the pressed rule right after the blue one, so it wins on order too', () => {
    expect(roundRules.map(line => line.split(' {')[0])).toEqual([
      '.roundbtn', '.roundbtn:active', '.roundbtn.go', '.roundbtn.go:active', '.roundbtn.pill', '.roundbtn.pill::after',
    ])
  })

  it('leave Next\'s pressed shade and the blue pill\'s look as they were', () => {
    expect(rule('.roundbtn:active')).toBe('.roundbtn:active { background: var(--fill-press); }')
    expect(rule('.roundbtn.go')).toBe('.roundbtn.go { background: var(--accent); color: #fff; }')
  })
})
