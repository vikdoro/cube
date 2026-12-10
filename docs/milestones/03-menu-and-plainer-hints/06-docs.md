# Docs

Status: done

**Reopened 2026-12-10 for the handle and the logo: work from section 7 of Behavior and the 2026-12-10 parts of the
test plan and acceptance criteria; sections 1–6 are what this feature did first and are history where section 7 says
otherwise.**

Milestone 3 "Menu and plainer hints", feature 6. The feature list and its decisions are in `README.md` next to this
file; the plan is `docs/plan.md`, section "3. Menu and plainer hints". Features 1–5 are built (specs `01`–`05` here):
the menu replaced the ? and its sheet, Esc opens and closes it, the progress is dots without boxes, the sheet is
deleted, and the short-screen tightening applies up to 640px only.

## Goal

`docs/spec.md`, the README, `docs/analytics.md`, the plan and the log describe the app as it now is, checked against
the code (`src/components/TopBar.vue`, `src/App.vue`, `src/roll/keys.ts`, `src/composables/useKeys.ts`,
`src/components/HintProgress.vue`, `src/text.ts`), not against the plan. Milestone 3 is marked done, with what the
build settled that the plan left open.

## Non-goals

- **No source change**: nothing under `src/` changes except `src/docs.test.ts` (already written). No CSS is removed;
  the unused `.btn`, `.chips` and `.actions` rules become a Next-up task, not this feature's work.
- `CLAUDE.md` is unchanged: its component list (`TopBar`, `RollBoard`, `RollCube`, `ScrambleButton`, `NextButton`,
  `HintProgress`) is still right; the menu lives in `TopBar`. A test guards that it names every component.
- `docs/backlog.md` is unchanged: every item is still true (the "saying more in the progress" idea already notes that
  milestone 3 removes the box per roll).
- Milestone-2 specs, specs `01`–`05` here, `docs/archive/` and `prototypes/` are history: not edited. Past lines in
  `docs/log.md` (PR #18 and older) stay as written.

## Behavior

The wording below was tried against the tests (all pass with it); use it as written unless the code says otherwise.
Long lines in `docs/spec.md` stay one line per bullet (the tests read bullets line by line).

### 1. `docs/spec.md`

**Current features**, change these bullets (the others stay):

- The board bullet: append one sentence: `On screens up to 640px tall the space under the board is a little tighter,
  so the hint's progress fits (the board doesn't change).` (App.vue and HintProgress.vue: `@media (max-height:
  640px)`.)
- The top bar bullet, replaced whole:
  `- The top bar: "Tadaroll" on the left (it can't be selected), and on the right two thin blue lines that open the
  menu and turn into a ✕ that closes it. The menu covers everything under the title: the goal cube, "Drag a row or
  column to roll it." and "Get every cube like this one." on two lines, and the Hints switch ("Shows each roll, one
  routine at a time"). Turning Hints on saves it and closes the menu a moment later, so the first roll shows; off
  leaves it open. The menu is closed on a first visit and after a reload (being open isn't saved). While it is open
  the board, Next and Scramble can't be reached by touch, keyboard or screen reader; focus moves to the switch, and
  back to the button when it closes. It fades in (at once with reduced motion) and closes at once.`
- The Hints bullet, replaced whole:
  `- Hints (on, and the board not solved): an arrow on the row or column to roll next, a round Next button that makes
  the roll, and the progress under it: a dot per stage, all one size (the current one blue, finished ones a dimmer
  blue, later ones grey), and the stage name ("Whites on top", "Half spin", "Quarter spins"). Step 1 gets every white
  on top in the fewest rolls; step 2 uses half spins (6 rolls) and quarter spins (5 rolls), the cheapest series. Hand
  rolls on the plan move it on; a wrong roll mid-routine adds the roll that takes it back, shown only by the arrow on
  the board; others replan. The thin blue frame (no dimming) shows only in step 2, round the cubes a half or quarter
  spin changes; step 1 ("Whites on top") has none. A new scramble with Hints on comes planned.`
- The Keyboard bullet, replaced whole:
  ``- Keyboard: arrows move a thin white outline (shown once an arrow is used, hidden on a touch or click),
  Shift+arrow rolls its row or column, ⌘Z / Ctrl+Z steps back (not past the scramble), N makes the next hinted roll,
  Enter scrambles once solved, Esc opens and closes the menu (holding it down doesn't flicker it); the `?` key does
  nothing. While the menu is open only Esc acts.``
- `Unit tests: N files, M tests (`npm test`).`: N and M from the final `npm test` run (19 files and 369 tests when
  this was specced; write what the run says).

**Next up**: the opening becomes `Nothing here is approved work yet. Milestones come from `docs/plan.md`, which has
none after milestone 3; ideas wait in `docs/backlog.md`. Smaller tasks:`, and the list is:

1. (unchanged) Move the Cloudflare project and domain to the Tadaroll name (in the backlog; ask first, it's deploy config).
2. `Remove the unused `.btn`, `.chips` and `.actions` rules from `src/style.css`, left over from the first version (no
   component uses them).` (Checked 2026-12-10: no `.vue`, `.ts` or `index.html` uses the classes `btn`, `primary`,
   `big`, `plain`, `icon` with `.btn`, `chips` or `actions`; only `.roundbtn` and `.iconbtn` are used. Don't write
   "3×3" here: the docs test allows it only inside the tag name.)

**Known bugs and limits**: replace the first item (real Safari on an iPhone SE, 553px, boxes cut off by about 35px)
with: `- On screens under about 535px tall the stage name under the hint's dots is cut off, by about 18px at 390×500
(measured in milestone 3, feature 5). Fixing it means letting the board shrink on short screens, which needs Viktor's
say (the board's look is out of scope).` (Source: spec `05`'s table: 9px to spare at 390×553 and −17.5px at 390×500
after the change, the name moving 0.5px per 1px of height, so it reaches the edge at about 535px; re-measured
2026-12-10 by the check: gap 0 at 390×535, −7.5px at 390×520. Orchestrator's decision to keep it as a limit.) The other
items stay.

Purpose and Out of scope stay.

### 2. `README.md`

- The hints-and-keyboard paragraph, replaced whole (wrapped at 120 columns like the rest):
  ```
  Hints (on in the menu) show an arrow on the roll to make, a Next button that makes it, and the routine's progress: a
  dot per stage and the stage's name. A frame shows round the cubes a half or quarter spin changes, only in step 2;
  "Whites on top" has none. The keyboard works too: arrows move an outline, Shift+arrow rolls, ⌘Z / Ctrl+Z steps back, N
  makes the next hinted roll, Enter scrambles once solved, and Esc opens and closes the menu.
  ```
- The opening paragraph doesn't mention the ? or the sheet; it stays.
- Code layout: the row `TopBar.vue, ScrambleButton.vue, NextButton.vue, HintProgress.vue | The title and ?, …` becomes
  two rows:
  ```
  | `src/components/TopBar.vue` | The title, the menu button and the menu it opens |
  | `src/components/ScrambleButton.vue`, `NextButton.vue`, `HintProgress.vue` | Scramble, Next, the hint's progress |
  ```

### 3. `docs/analytics.md`

Line 13, the first Non-goals bullet: `key presses or help-sheet views.` → `key presses or opening the menu.` The rest
holds (checked: `hints` is sent by `useRoll`'s `setHints`, which the menu's switch calls; Scramble and Enter send
`scramble`); leave it.

### 4. `docs/plan.md`, section 3

- `Status: not started` → `Status: done`.
- Just above the `Features:` line (which is already right, keep it), add:
  ```
  Settled in the build (2026-12-10):
  - **The menu is a plain region, not a `<dialog>`**: the button that opens it is also its ✕ and sits in the bar, and a
    modal `<dialog>` would make that button inert too. The stage behind is made `inert` instead (no touch, keyboard or
    screen reader), and the menu lives in `TopBar.vue` with the bar.
  - **Focus** goes to the Hints switch when the menu opens, and back to the button when it closes.
  - **Motion**: opening fades (at once with reduced motion); closing is instant.
  - **Short screens**: the tightening was kept, but only up to 640px tall, with the row under the board 56px: at
    390×553 the stage name is cut off without it, and 390×667 fits without it. Below about 535px the name is still cut
    off, by about 18px at 500px (a known limit in `docs/spec.md`).
  ```
  Nothing else in the plan changes (the "Decided" bullets are history of what was asked).

### 5. `docs/log.md`

The top line (2026-12-09, "Planned milestone 3 …", PR #19) is replaced by one line, no second one:

`- 2026-12-10: Milestone 3 planned and built: a two-line menu button whose menu takes over the view replaces the ? and
its help sheet, Esc opens and closes the menu (the `?` key is gone), the hint's progress is stage dots of one size with
no box per roll, the help sheet and bottom sheet are removed, short screens are tightened only under 640px, and the
docs describe it all ([PR #19](https://github.com/vikdoro/cube/pull/19))` (one line in the file).

### 6. Statuses

This spec's `Status:` and feature 6's in `README.md` next to it: `built` when done.

### 7. The handle and the logo (2026-12-10)

After the milestone, Viktor took the prototype's variant 1 "Logo cube" (`prototypes/roll/index.html`) as the main
screen: "I'd make the title 24px" and, for short screens, "Accept the overlap". It is built in two commits on the
branch `tadaroll-handle` (a5db6c6, 6cefa4e; specs `02`–`05` here, each with a `## Changes` entry of 2026-12-10). The
code now does this (checked in `src/components/TopBar.vue`, `src/components/GameMenu.vue`, `src/App.vue`,
`src/components/HintProgress.vue`):

- The bar: a small solved cube (28px, decorative) and "Tadaroll" at 24px, unselectable. No button.
- The handle: near the bottom edge, two grey bars with a small ? between them. A tap opens the menu, and so does a pull
  up (24px). It is inert while the menu is open.
- The menu: a sheet from the bottom over a dimming veil, headed "How to play" with a ✕, the goal cube beside the two
  lines, and the Hints switch. It closes by the ✕, a tap on the veil (the press must start there), a pull down by the
  grab bar or the head (past 80px; less springs back) and Esc. Hints on closes it after 260ms; off leaves it open.
  Focus goes to the switch on opening, back to the handle on closing. The stage is inert while it is open. It fades and
  slides in (none with reduced motion), and closes at once.
- Short screens: both tightening rules (`App.vue`, `HintProgress.vue`) apply up to 700px tall again, so the stage name
  clears the handle at 390×667. With Hints on, under about 636px tall the handle overlaps the dots and the stage name
  (accepted by Viktor, 2026-12-10). Under about 535px the name is still cut off, by about 18px at 390×500 (the
  tightening's values didn't change, so feature 5's measure holds).
- Keys, Hints, saving and analytics: unchanged. README and `CLAUDE.md` were already updated in 6cefa4e.

Change only these files:

**`docs/spec.md`** (one line per bullet, as before):

- The board bullet: its last sentence becomes `On screens up to 700px tall the space under the board is a little
  tighter, so the hint's stage name clears the handle (the board doesn't change).`
- The top bar bullet, replaced whole: `- The top bar: a small solved cube as a logo, then "Tadaroll" at 24px (it can't
  be selected). It has no buttons.` (It must not say "menu", "✕" or "thin blue lines".)
- A new bullet right after it, starting `- The menu: `:
  `- The menu: a handle near the bottom edge, two grey bars with a small ? between them, opens it by a tap or a pull up.
  It is a sheet from the bottom over a dimming veil: "How to play" with a ✕, the goal cube beside "Drag a row or column
  to roll it." and "Get every cube like this one." on two lines, and the Hints switch ("Shows each roll, one routine at
  a time"). It closes by its ✕, a tap on the veil, a pull down by its top (a short one springs back) or Esc. Turning
  Hints on saves it and closes the menu a moment later, so the first roll shows; off leaves it open. The menu is closed
  on a first visit and after a reload (being open isn't saved). While it is open the board, Next and Scramble can't be
  reached by touch, keyboard or screen reader; focus moves to the switch, and back to the handle when it closes. It
  fades and slides in (at once with reduced motion) and closes at once.`
- Keyboard, Hints and the rest of Current features stay. `Unit tests: N files, M tests` from the final `npm test`.
- **Known bugs and limits**: the 535px item is replaced by one merged item (no second short-screen item):
  `- With Hints on, on screens under about 636px tall the handle at the bottom overlaps the hint's dots and stage name;
  Viktor accepted this on 2026-12-10. Under about 535px the stage name is also cut off, by about 18px at 390×500
  (measured in milestone 3, feature 5). Fixing either means letting the board shrink on short screens, which needs
  Viktor's say (the board's look is out of scope).` The other items stay.
- No `640px` and no "two thin blue lines" anywhere in the file. Purpose, Next up and Out of scope stay.

**`docs/plan.md`**, section 3 only: a new paragraph between the "Settled in the build (2026-12-10)" list and the
`Features:` line, with a blank line before and after it. Nothing above it changes (it is history):

`Changed after the milestone (2026-12-10, Viktor, [PR #20](https://github.com/vikdoro/cube/pull/20)): the two lines
and the menu that took over the view became a handle near the bottom edge (two bars and a ?) that opens the menu as a
sheet from the bottom (`GameMenu.vue`), and the title became 24px with a small solved cube before it as a logo, both
from the prototype's "Logo cube" variant. The tightening applies up to 700px tall again; under about 636px the handle
overlaps the hint's progress, an accepted limit in `docs/spec.md`.`

**`docs/log.md`**: one new line at the top (above the PR #19 line, which stays as written):

`- 2026-12-10: The menu moved to a handle near the bottom edge (two grey bars and a ?) that opens it as a sheet from
the bottom, closed by its ✕, the veil, a pull down or Esc; the title is 24px with a small solved cube before it as a
logo; short screens are tightened up to 700px again, and under about 636px the handle overlaps the hint's progress
(accepted); the docs describe it all ([PR #20](https://github.com/vikdoro/cube/pull/20))` (one line in the file).

**`src/text.ts`**, the comment on `MENU` only: `/** The handle's name for a screen reader (it opens the menu). */`
(one line; no "button"). No code changes.

**`docs/backlog.md`**: unchanged (checked: every item still holds). README, `CLAUDE.md`, `docs/analytics.md`: unchanged
(already right after 6cefa4e).

**Statuses**: this spec's and feature 6's in `README.md` next to it go to `built` when done.

## Design

Docs only. Decisions:

- **CLAUDE.md untouched**: no line in it is wrong; the task says to change it only then, and to keep it short.
- **The short-screen limit stays a limit**, smaller (under about 535px, 18px at 500px), not removed: feature 5
  measured it, and fixing it means the board shrinks, which is out of scope (orchestrator's decision, 2026-12-10).
- **The unused CSS is a task, not done here**: this feature changes no source; the task is small and separate.
- **One log line for PR #19**: CLAUDE.md asks for one line per pull request; the planning line becomes the whole PR's.
- **"Settled in the build"** goes in the plan, not in "Decided": "Decided" is what Viktor asked; this is what the
  build chose where the plan left it open (the means for the menu) or said otherwise (the tightening kept).

## Test plan

`src/docs.test.ts` (written). Changed:
- "README.md, as of the cleanup": the keys test no longer wants `?`; it wants "Esc opens and closes the menu" and no
  `?` in the paragraph.
- "docs/spec.md, describes the game": `How to play` (the sheet's title) replaced by `menu` and `Esc`.

Removed: "names the Safari limit on an iPhone SE, and that fixing it is Viktor's call" (553px, 35px).

Added, `describe('milestone 3's docs (2026-12-10)')`:
- README, CLAUDE.md and docs/spec.md name no help sheet, bottom sheet, `HelpSheet`/`BottomSheet`, box per roll or
  "How to play"; the spec no "thin blue ?".
- spec: the top bar bullet (the one with ✕) starts "- The top bar" and says "Tadaroll" (quoted), can't be selected,
  two thin blue lines, goal cube, a moment later, first visit, isn't saved, focus, switch, can't be reached, and the
  two menu lines and the switch's note from `src/text.ts`.
- spec: the Keyboard bullet says "Esc opens and closes the menu", "the `?` key does nothing", "While the menu is open
  only Esc acts", and the other keys.
- spec: the Hints bullet says "dot per stage, all one size", the three stage names from `src/text.ts`, "takes it
  back", "arrow on the board", and no "box".
- spec: a feature bullet with 640px says "under the board"; no 700px anywhere.
- spec: Next up says "none after milestone 3", not "not started", has exactly two items, the first Cloudflare, the
  second naming `` `.btn` ``, `` `.chips` ``, `` `.actions` ``, `` `src/style.css` `` and "unused".
- spec: a limit with 535px says 390×500, 18px, stage name, shrink, Viktor; the limits say no 553, bare 35px (not part of 535px),
  boxes or iPhone SE.
- README: the hints paragraph says "(on in the menu)"; the `TopBar.vue` row says "menu button" and has no `?`.
- CLAUDE.md names every component in `src/components/` (passes now; a guard).
- analytics.md: no "help sheet"/"help-sheet"; the "Tracking single rolls" bullet names the menu.
- plan: section 3 `Status: done`; after `Settled in the build (2026-12-10):` it names inert, `<dialog>`, `TopBar.vue`,
  Hints switch, focus, fades, 640px, 56px; the Features line is kept.
- log: the first entry starts `- 2026-12-10: `, ends with the PR #19 link, says planned and built, menu, sheet, Esc,
  dots of one size, 640px, docs; exactly one line has `/pull/19`.

Kept as they are: everything else, including the PR #18 log test (that line stays) and the 390×667 / mouse rule on the
limits (still true).

**2026-12-10 (the handle and the logo).** Changed in `src/docs.test.ts`:
- The stale list no longer bans "bottom sheet" and "How to play" (the menu is a sheet headed so again).
- The top bar test: the bar bullet says solved cube, logo, "Tadaroll", 24px, can't be selected, and no ✕, thin blue
  lines or menu; no "two thin blue lines" in the spec.
- New: the `- The menu` bullet says handle, bottom edge, ?, a tap, pull up, sheet, veil, ✕, pull down, Esc, goal cube,
  a moment later, first visit, isn't saved, focus, switch, can't be reached, back to the handle, reduced motion, and
  quotes `MENU_TITLE`, `MENU_LINES` and `HINTS_NOTE` from `src/text.ts`.
- The tightening test: a bullet with 700px says under the board and handle; no 640px in the spec.
- The limit test: exactly one item names 636px or 535px, and it says Hints, handle, overlaps, dots, stage name,
  accepted, 2026-12-10, 535px, 390×500, 18px, cut off, shrink, Viktor; no 553, bare 35px, boxes, iPhone SE or 640px.
- The PR #19 log test finds its line by the link, not as the top line.
- New `describe('the handle and the logo's docs (2026-12-10)')`: the plan's section 3 has a paragraph starting
  `Changed after the milestone (2026-12-10` before `Features:` that says handle, bottom, sheet, `` `GameMenu.vue` ``,
  logo, 24px, 700px, 636px and links PR #20, and section 3 still says "two thin blue lines top right"; the log's top
  line is dated 2026-12-10, ends with the PR #20 link, says handle, sheet, logo, 24px, 700px, 636px, docs, and only
  one line has `/pull/20`; the doc comment right above `export const MENU =` in `src/text.ts` is one `/** … */` line
  naming the handle and not "button".

Run on 2026-12-10 before the change: 7 of 42 in `src/docs.test.ts` fail (the seven above that pin new text).

Run before the change (first pass): 12 of 38 in `src/docs.test.ts` fail (the 12 above that pin new text); the CLAUDE.md component
guard passes.

## Acceptance criteria

- [ ] `npx vitest run src/docs.test.ts` passes; `npm test` and `npm run build` pass.
- [ ] `docs/spec.md`'s "Unit tests: N files, M tests" matches the final `npm test` output exactly.
- [ ] `git diff --stat` lists only `README.md`, `docs/spec.md`, `docs/plan.md`, `docs/log.md`, `docs/analytics.md`,
      `src/docs.test.ts` and the two status lines in `docs/milestones/03-menu-and-plainer-hints/` (this spec and
      `README.md`); no other `src/` file, no `CLAUDE.md`, `docs/backlog.md`, `docs/archive/`, `prototypes/` or
      milestone-2 spec.
- [ ] `grep -n "help sheet\|help-sheet\|box per roll\|How to play" README.md CLAUDE.md docs/spec.md docs/analytics.md`
      prints nothing.
- [ ] Read-through at `npm run dev` (http://localhost:5173): the two lines open the menu (goal cube, two lines, Hints
      switch) and turn into a ✕; Esc opens and closes it, `?` does nothing; Hints on closes it after a moment and the
      progress is dots and a stage name only; each claim in the changed bullets holds.
- [ ] `docs/log.md` has exactly one line with `/pull/19`, dated 2026-12-10, at the top.

2026-12-10 (the handle and the logo):
- [ ] `npm test` and `npm run build` pass; `docs/spec.md`'s "Unit tests" line matches the final `npm test` output.
- [ ] `git diff --stat` lists only `docs/spec.md`, `docs/plan.md`, `docs/log.md`, `src/text.ts` (the one comment line)
      and the two status lines in `docs/milestones/03-menu-and-plainer-hints/`, besides `src/docs.test.ts` and this spec.
- [ ] `grep -n "640px\|thin blue lines" docs/spec.md` prints nothing (the Hints bullet's "thin blue frame" stays); `docs/log.md`'s top line links PR #20.
- [ ] Read-through at `npm run dev` (http://localhost:5173): each claim in the top bar, menu, board and limit bullets
      holds (the logo and 24px title; the handle opens the sheet by a tap and a pull up; ✕, veil, pull down and Esc
      close it; with Hints on at 390×600 the handle sits on the dots and name, at 390×667 it clears them).

## Changes

- 2026-12-10: Reopened for the handle and the logo (Viktor took the prototype's "Logo cube" variant, a 24px title and
  the overlap on short screens): `docs/spec.md` describes the logo bar, the handle and its sheet, the tightening up to
  700px and one merged short-screen limit (636px overlap, 535px cut-off); the plan gets a dated note; the log a line for
  PR #20; `src/text.ts`'s `MENU` comment names the handle. See Behavior section 7.
