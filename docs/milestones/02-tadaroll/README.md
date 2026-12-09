# Milestone 2: Tadaroll

The plan is `docs/plan.md`, section "2. Tadaroll". The reference is the prototype `prototypes/roll/index.html`: its
top comment is the data model, and its look, rules and hint planner are what these features port. The 3×3 app this
replaces is tagged `tadacube-3x3`.

The order keeps the app building at every step: the Roll model and hints come first as pure modules, the board then
takes over the screen, and the 3×3 is removed once nothing uses it.

## 1. Roll model

Status: done

A pure module (no Vue) for the 2×2 Roll board: where each cube is and its way up, the eight rolls, a full random
scramble, the fixed first scramble, the solved check and stepping back through the rolls made since the scramble.

Done when:
- Each roll followed by its opposite gives back the same board, and four of the same roll do too.
- A random scramble is never solved, and the fixed first scramble is the prototype's.
- Stepping back through every roll since the scramble returns the board to the scramble.

Depends on: none.

## 2. Roll hints

Status: done

A pure module that plans the hint from any board (step 1: every white on top in the fewest rolls; step 2: the
cheapest series of half spins and quarter spins) and keeps the plan in step with each roll, by hand, by Next or by
stepping back.

Done when:
- Following the hint's rolls from any of 200 random scrambles always ends solved.
- Step 1 never takes more rolls than the fewest possible to get every white on top (checked against a search).
- A roll off the plan mid-routine adds the roll that takes it back; stepping back moves the plan back; any other roll
  off the plan replans.

Depends on: 1.

## 3. Saved game

Status: done

The game in progress and the Hints setting are kept in `localStorage` under a new key, and a reload carries on from
them; missing, old or broken data starts on the fixed first scramble with hints off.

Done when:
- Saving then loading gives back the same board, rolls since the scramble and Hints setting.
- Missing data, the 3×3 app's saved data, or data that doesn't fit the shape loads as a fresh game without throwing.
- Storage that throws (private mode) leaves the game working, just unsaved.

Depends on: 1.

## 4. Roll board on screen

Status: done

The app shows the Roll board instead of the 3×3: the title "Tadaroll" (top bar and page title), the four bevel cubes
centred vertically at 96% of the width, and dragging a row or column rolls it, one place per cube's width, with the
cube that leaves one edge sliding in from the other.

Done when:
- A drag across a row or column rolls it the right way and as many places as the finger went; dragging back undoes it.
- The board is saved after each roll and comes back the same after a reload.
- At 390px wide nothing scrolls sideways, and the board sits in the middle of the space under the title.

Depends on: 1, 3.

## 5. Remove the 3×3

Status: done

Delete what Tadaroll no longer uses: the 3×3 board and its controls, the drills and Practice sheet, the method hint
and step labels, `?debug`, the opening and its tests, the drill analytics events, and the `flatcube` dependency.

Done when:
- `flatcube` is gone from `package.json` and the lockfile, and nothing imports it.
- `npm run build` and `npm test` pass with only Tadaroll's code and tests left.
- Loading the app shows the board at once, with no opening.

Depends on: 4.

## 6. Scramble once solved

Status: done

When the board is solved, a small blue Scramble button (shuffle icon and the word) shows under the board and deals a
new full scramble; at any other time it isn't there.

Done when:
- Solving the board shows Scramble; a press deals a new, unsolved board and the button goes.
- The board doesn't move when the button appears or goes.

Depends on: 4.

## 7. Help sheet

Status: done

A thin blue ? top right (its right edge lined up with the screen edge as the title's left edge is) opens a bottom
sheet with "How to play", the goal cube, the one line of how-to text and the Hints switch; turning Hints on saves the
setting and closes the sheet.

Done when:
- The ? opens the sheet; ✕, a pull down or a tap outside closes it.
- The Hints switch shows the saved setting, changes it, and the change survives a reload.
- The sheet's text comes from `src/text.ts`.

Depends on: 3, 4.

## 8. Hints on the board

Status: todo

With Hints on and the board not solved: an arrow on the row or column to roll next, a frame round the cubes the
current routine changes (the other cubes stay as they are; no dimming, unlike the prototype), a Next button that makes that roll, and the hint's progress under it
(stage dots, the routine's name, one box per roll).

Done when:
- Pressing Next until it goes always ends on the solved board, with Scramble showing.
- A hand roll on the plan moves the progress on; one off the plan shows the roll that takes it back.
- With Hints off there is no arrow, frame, Next or progress; a new scramble with Hints on comes planned.

Depends on: 2, 6, 7.

## 9. Keyboard

Status: todo

A selected cube shown with an outline; arrow keys move it, Shift+arrow rolls its row or column, ⌘Z / Ctrl+Z steps
back, N makes the next hinted roll, Enter scrambles once solved, ? opens the sheet and Esc closes it.

Done when:
- Every key does what's listed, and none of them act while the sheet is open (except Esc and ?).
- Stepping back past the scramble does nothing.
- The outline only shows once a key is used, not for touch or mouse.

Depends on: 4, 6, 7, 8.

## 10. Analytics

Status: todo

Umami events for Tadaroll: `solved` (rolls since the scramble as a bucket, and whether Hints was on), `scramble` and
`hints` (on or off); the time per visit stays as it is.

Done when:
- Each event is sent once at the right moment with the right data, and none are sent without Umami or when it throws.
- No 3×3 event name is left in the code.

Depends on: 6, 7.

## 11. Name, deploy and docs

Status: todo

The rename finished outside the screen: the package name, the README, and `docs/spec.md` rewritten to describe
Tadaroll; the stale engine docs at the repo root go. The Cloudflare project and domain stay as they are for now.

Done when:
- `docs/spec.md` describes Tadaroll only (purpose, features, limits, out of scope), and nothing in the docs outside
  `docs/archive/` and the plan still describes the 3×3 as current.
- `package.json` uses the name `tadaroll`, `wrangler.jsonc` is unchanged, and the build deploys as before.

Depends on: 1–10.

## Decisions

Viktor, 2026-12-09, answering the questions on this list:
- Cloudflare: the same project and domain as before; changing them is for later (backlog).
- The 3×3 is removed right after the Roll board takes over (feature 5); until then it sits unused but builds.
- `docs/spec.md` is rewritten once, at the end (feature 11).
- No dimming: while a routine runs, only the frame marks the cubes it changes.
- `solved` event buckets: 1–20, 21–50, 51–100 and over 100 rolls.
