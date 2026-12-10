# Short screens again

Status: done

Milestone 3 "Menu and plainer hints", feature 5. The feature list and its decisions are in `README.md` next to this
file; the plan is `docs/plan.md`, section "3. Menu and plainer hints" (the "Short screens" bullet). Features 1–4 are
built: the progress is dots and a stage name (no boxes), and the menu takes over the view.

## Goal

The tightening under 700px (2026-12-09) was added so the hint's per-roll boxes fit at 390×667. The boxes are gone, so
it was measured again. Result: 390×667 now fits with the tall spacing, so the tightening no longer applies there; in
Safari on an iPhone SE (390×553, toolbars showing) the stage name is still cut off without it, and only just fits with
it. So the tightening stays, for screens up to 640px only, with the row under the board 4px shorter so the stage name
has a margin, and its comments say why.

**With the handle (2026-12-10).** The menu button is now a handle fixed near the bottom edge (feature 2): 44px tall,
its bottom `14px + env(safe-area-inset-bottom)` above the screen's. At 390×667 the tall spacing puts the stage name
(bottom 631) on the handle (top 609). So the tightening applies up to **700px** tall again, both rules (App's and
HintProgress's), and the name ends near 601, about 15px clear of the handle's bars. Below about 636px tall, with Hints
on, the handle overlaps the dots and the stage name (390×553 included); Viktor accepted that ("Accept the overlap"): a
known limit, not fixed here, and the board doesn't shrink.

## Non-goals

- The board's size and place don't change on any screen (`docs/spec.md` "Out of scope"); `.stage`, `.boardwrap` and
  the tall rules (`.under` 24px, `.row` 72px, `.quiet` gap 10px, `.label` -4px) stay.
- No change to the menu: it fits at every size measured (below).
- `docs/spec.md`, the README, `CLAUDE.md` and `docs/log.md` are feature 6's (including the iPhone SE limit and
  `src/docs.test.ts`, which pins it). No edits to milestone-2 specs or `docs/archive/`.

## Measurements

Headless Chromium, `npm run build` + `npx vite preview`, `localStorage.tadaroll` cleared, reduced motion, Hints turned
on from the menu, then Next pressed until solved. All values in px from the top of the viewport. "Name" is the bottom
of the stage name under the dots (the lowest thing with Hints on); "gap" is viewport height minus that. "Pill" is the
bottom of Scramble once solved. "Scrolls" is whether the content overflows the page with Hints on (`body` taller than the viewport; `html` and `body` are `overflow: hidden`, so it is cut off, not scrolled). The menu's content (`.menubody`)
is measured with the menu open.

| 390× | board top / size / bottom | menu top–bottom | before: name (gap), pill, scrolls | no tightening: name (gap), pill, scrolls | after: name (gap), pill, scrolls |
|---|---|---|---|---|---|
| 844 | 234.5 / 359 / 593.5 | 294–582 | 719.5 (124.5), 672.5, no | same | same |
| 667 | 146 / 359 / 505 | 206–493 | 605 (62), 566, no | 631 (36), 584, no | 631 (36), 584, no |
| 553 | 89 / 359 / 448 | 149–436 | 548 (**5**), 509, no | 574 (**−21**, cut off), 527, **yes** | 544 (**9**), 507, no |
| 500 | 62.5 / 359 / 421.5 | 122–410 | 521.5 (−21.5), 482.5, yes | 547.5 (−47.5), 492.5, yes | 517.5 (−17.5), 480.5, yes |

- "Before" is the code as it is (rules at 700px, `.row` 60px). "After" is this spec (rules at 640px, `.row` 56px).
- The board and the menu are the same in all three columns. The menu fits at every size, with ≥ 73px to spare at 553.
- Without the tightening the name is about 0.5px lower for every 1px less height (the board is centred), so it keeps
  ≥ 8px under it down to about 611px. 640px is a round breakpoint between that and 667.
- 390×500 is a lower bound only: the name is cut off by about 18px there before and after (the board would have to
  shrink, which is Viktor's call). Scramble fits at every size.

## Behavior

1. At 390×844 the space under the board is the tall one (`.under` 24px, `.row` 72px, `.quiet` gap 10px, `.label`
   -4px). From 700px tall down (390×667 included) it is the tight one (`.under` 12px, `.row` 56px, `.quiet` gap 6px,
   `.label` -2px), so at 390×667 with Hints on the stage name clears the handle (2026-12-10).
2. At 390×553 with Hints on, the dots and the stage name show in full with at least 8px under the name (9px measured),
   and nothing scrolls; Scramble shows in full once solved. The handle overlaps them there, and on any screen under
   about 636px tall with Hints on: accepted (known limit, 2026-12-10).
3. The open menu shows the goal cube, the text and the switch in full at 390×667 and 390×553 (unchanged).
4. The board's top, size and bottom are as in the table at every size.

## Design

`src/App.vue`, the last rule in the style, with its comment replaced:

```css
/* up to 700px tall (390×667 included) the stage name under the dots would sit on the handle at the bottom, and in
   Safari on an iPhone SE (390×553) it would be cut off (measured, milestone 3 feature 5) */
@media (max-height: 700px) { .under { padding-top: 12px; } .row { min-height: 56px; } }
```

`src/components/HintProgress.vue`, the last rule, with its comment replaced:

```css
/* up to 700px tall: tighter, with App's rule, so the stage name clears the handle at 390×667 and isn't cut off at 390×553 */
@media (max-height: 700px) { .quiet { gap: 6px; } .label { margin-top: -2px; } }
```

- Why 56px: Next is 52px, so it still has 2px of row above and below; the name moves up 4px, 5px → 9px of margin.
  The pill (38px) and the gap from the board to Next (14px) are unaffected in look.
- The comments must name 553, 667 and the handle (and Safari, in `App.vue`). Neither file may contain `640px`
  any more (2026-12-10; it was the other way round before the handle).

## Test plan

Tests read the sources as text (`?raw`); no DOM. Changed (no tests added or removed):

- `src/App.test.ts`, "tightens the space under the board up to 700px, so the stage name clears the handle, never the
  board" (2026-12-10; was "…below 640px only…"): the tall rules and the board's width rule as before; no `640px`; the
  `@media (max-height: 700px)` rule is last, after the reduced-motion rule, holds exactly `.under { padding-top: 12px }`
  and `.row { min-height: 56px }`, names no board/stage/cq; the comment right above it names 553, 667, Safari and the
  handle.
- `src/components/HintProgress.test.ts`, "keeps the short-screen rule for the dots and the name up to 700px"
  (2026-12-10): no `640px`; the `@media (max-height: 700px)` rule after `.label {`, holds exactly `.quiet { gap: 6px }`
  and `.label { margin-top: -2px }`; its comment names 553, 667 and the handle.

Both fail now (`700px` is still there). They passed (358/358) with the Design applied, which was then reverted.

## Acceptance criteria

- [ ] `npm test` passes, with the two tests above unchanged.
- [ ] `npm run build` passes.
- [ ] Re-measuring as under "Measurements": at 390×553 the name's bottom ≤ 545 (gap ≥ 8) and no scroll; at 390×667
      the name's bottom about 601 (≥ 8px above the handle's top bars, about 15px measured by eye against the prototype);
      the board's numbers unchanged at every size.
- [ ] By eye at 390×667 (dev tools' device mode, Hints on, fixed first scramble): the stage name sits clear above the
      handle, as in `prototypes/roll/index.html#logo` at the same size. At 390×553 the handle overlaps the dots/name
      (accepted).
- [ ] `git diff --stat` shows only `src/App.vue`, `src/components/HintProgress.vue`, the two tests above, this spec and
      the milestone's `README.md` (status lines); no change to `docs/spec.md`, the README, `CLAUDE.md` or `docs/log.md`.
      (2026-12-10: this change is built together with feature 2's; its spec lists the files for both.)
- [ ] This spec's and feature 5's `Status:` are `built`.

## Changes

- 2026-12-10: The tightening applies up to 700px tall again (both rules), so the stage name clears the new handle
  at 390×667; below about 636px tall with Hints on the handle overlaps the dots and the name, which Viktor accepted as
  a known limit.
