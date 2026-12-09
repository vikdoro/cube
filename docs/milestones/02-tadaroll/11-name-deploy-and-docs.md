# Name, deploy and docs

Status: done

Milestone 2 "Tadaroll", feature 11. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll". Features 1–10 are built; this one finishes the rename outside the screen.

## Goal

The app on screen is already Tadaroll; the package and the docs still say `cube`, Tadacube and the 3×3. Rename the
package to `tadaroll`, and rewrite `README.md`, `docs/spec.md` and the opening of `CLAUDE.md` so they describe
Tadaroll as built, so the next agent or reader isn't sent to an engine, drills or `?debug` that no longer exist. Mark
milestone 2 done in the plan.

## Non-goals

- No code change under `src/` (apart from the new test, already written) and no change to `index.html` (its title is
  already "Tadaroll").
- `wrangler.jsonc` is unchanged: the Cloudflare project (`cube`) and its domain stay (decision, 2026-12-09; moving
  them is in `docs/backlog.md`). No change to CI, `vite.config.ts`, `tsconfig*` or any dependency.
- `docs/archive/`, `docs/milestones/01-opening/` and the other milestone specs are history: leave them. Past lines in
  `docs/log.md` stay as written. `docs/analytics.md` and `docs/backlog.md` are already right; leave them.
- `prototypes/` stays as it is.
- The root `engine-handoff.md` and `engine-spec.md`: already gone from the root (only the copies in `docs/archive/`
  remain, which stay). Nothing to delete; the test guards that they don't come back.

## Behavior

### 1. Package name

- `package.json`: `"name": "tadaroll"`. Nothing else in it changes (version, scripts, dependencies stay).
- `package-lock.json`: the top-level `name` and `packages[""].name` become `tadaroll`. Regenerate it, don't hand-edit:
  after editing `package.json`, run `npm install --package-lock-only` (or `npm install`), then `git diff
  package-lock.json` must show only those two `name` lines. If anything else moves (versions, resolved URLs), revert
  the lockfile and change just the two lines by hand instead, and say so in the report.
- Deploy: `wrangler.jsonc` untouched (`"name": "cube"`, serves `./dist`), `npm run deploy` unchanged. Cloudflare's
  Git build doesn't read the package name, so the build deploys as before.

### 2. `README.md` (rewrite)

Plain words, terse, matching the house style. Sections, in this order:

1. `# Tadaroll`, then a short paragraph: what it is (a small puzzle on a 2×2 board of cubes, seen from above with
   their sides folded out; dragging a row or column rolls every cube in it one place over, the one leaving an edge
   coming in at the other; the goal is every cube white side up and turned like the goal cube). Mention Hints (an
   arrow, Next and the routine's progress, and a frame round the cubes a spin changes, with the words "only in step
   2" and "Whites on top" has none) and the keyboard (arrows, Shift+arrow, ⌘Z / Ctrl+Z, N, Enter once solved, ?, Esc) in a line each. One sentence of history: it
   replaced the app's first version, a cube-solving teacher, whose last version is the git tag `tadacube-3x3`. Don't write "3×3" anywhere
   else, and don't write "Tadacube" (the test allows the 3×3 only inside the tag name).
2. Stack line: Vue 3 (Composition API) + TypeScript + Vite + Vitest, static assets on Cloudflare Workers, no
   backend; the game and the Hints setting are saved in `localStorage`.
3. The commands block: `npm install`, `npm run dev  # http://localhost:5173`, `npm test  # vitest`, `npm run build
   # type-check + dist/`, `npm run deploy  # build + wrangler deploy`. Under it: Cloudflare builds and deploys `main`
   on every push and gives each pull request a preview link; the Cloudflare project is still named `cube` (renaming
   it is in the backlog). Analytics: a pointer to `docs/analytics.md` (Umami, production builds with
   `VITE_UMAMI_WEBSITE_ID` only).
4. `## Code layout`: a table, one row per folder or file group, naming **every** non-test `.ts`/`.vue` file in
   `src/roll/`, `src/composables/` and `src/components/` by name (the test checks the base names: `model`, `hints`,
   `save`, `geometry`, `drag`, `keys`, `useRoll`, `useKeys`, `BottomSheet`, `HelpSheet`, `HintProgress`,
   `NextButton`, `RollBoard`, `RollCube`, `ScrambleButton`, `TopBar`), plus `App.vue`/`main.ts`, `text.ts`,
   `analytics.ts`. Say what each does in a few words (read each file's top comment). Mention `src/roll/` is pure (no
   Vue) and every module has a `.test.ts` next to it, and that `prototypes/roll/index.html` is the reference the game
   was ported from.
5. `## Docs`: one line each for `docs/spec.md` (what the app does today), `docs/plan.md` (milestones),
   `docs/milestones/` (features and specs), `docs/backlog.md`, `docs/log.md`, `docs/analytics.md`.

Gone: "The engine" section, the `?debug` paragraph, the board/notation tables, the drill paragraphs, the old Code
layout table.

### 3. `docs/spec.md` (rewrite, once)

Title `# Spec`, then exactly these `##` sections in this order: `Purpose`, `Current features`, `Next up`, `Known bugs
and limits`, `Out of scope`. Describe the app as built in features 1–10 (read their specs in this folder and the code
when in doubt; the spec must match the code, not the prototype).

- **Purpose**: Tadaroll is a small public puzzle game, mobile first: a 2×2 board of cubes, roll rows and columns
  until every cube is white side up like the goal cube. One sentence of history with the tag `tadacube-3x3` (as in the
  README).
- **Current features** (bullets, each a line or two):
  - The board: four bevel cubes, centred under the title, 96% of the width (never taller than the space). A drag on a
    row or column rolls it one place per cube's width the finger travels, back if it comes back, with the wrap-around
    slide.
  - First load opens on a fixed full scramble; Scramble (small blue pill, shuffle icon and the word) shows under the
    board only once it's solved and deals a new full random scramble. No levels, move counter or Undo button.
  - The top bar: "Tadaroll" left, a thin blue ? right that opens the help sheet: "How to play", the goal cube, the one
    line, and the Hints switch ("Shows each roll, one routine at a time"); turning Hints on saves it and closes the
    sheet; ✕, a tap outside, Esc or a pull down close it.
  - Hints (on and board not solved): an arrow on the row or column to roll next, a thin blue frame round the cubes
    the routine changes (no dimming), a round Next button that makes the roll, and the progress under it (stage dots,
    the stage name — "Whites on top", "Half spin", "Quarter spins" — and a box per roll). Step 1 gets every white on
    top in the fewest rolls; step 2 uses half spins (6 rolls) and quarter spins (5 rolls), the cheapest series. Hand
    rolls on the plan move it on; a wrong roll mid-routine adds the roll that takes it back; others replan. A new
    scramble with Hints on comes planned.
  - Keyboard: arrows move a thin white outline (shown once an arrow is used, hidden on a touch or click),
    Shift+arrow rolls its row or column, ⌘Z / Ctrl+Z steps back (not past the scramble), N makes the next hinted
    roll, Enter scrambles once solved, ? opens or closes the help sheet, Esc closes it; while the sheet is open only
    Esc and ? act.
  - Saving: the game in progress (where each cube is, its way up, the rolls since the scramble) and the Hints setting
    in `localStorage` under `tadaroll`, after each change; a reload carries on. Missing, old (from the first version), broken or
    impossible data starts fresh; storage that throws leaves the game working, unsaved. The hint is replanned on load.
  - Dark theme only, the system font.
  - Analytics: Umami, cookieless, production builds with `VITE_UMAMI_WEBSITE_ID` only: `solved` (rolls bucket, Hints
    on), `scramble`, `hints` (on/off), and `visit-end` (rolls and visible time per visit, as buckets); see
    `docs/analytics.md`.
  - The Hints bullet words the frame as shown only in step 2 (while a half or quarter spin runs, round the cubes it
    changes); step 1 ("Whites on top") has none. The words "only in step 2" appear in the bullet, as in the README.
  - Unit tests: the count of files and tests from the final `npm test` run (21 files at the 2026-12-09 change;
    write the real numbers).
- **Next up** (short, numbered; nothing here is approved work yet — say milestones come from `docs/plan.md`, which
  has none after milestone 2, and ideas from `docs/backlog.md`):
  1. Move the Cloudflare project and domain to the Tadaroll name (backlog; ask first, it's deploy config).
  (No lint step: CLAUDE.md says not to invent one; "No lint step." stays as a known limit.)
- **Known bugs and limits**:
  - In real Safari on an iPhone SE the toolbars leave about 553px of height, so the hint's last boxes can still be cut
    off by about 35px (the short-screen fix covers the 667px device-mode height only). Fixing it means letting the
    board shrink on short screens, which needs Viktor's say (the board's look is out of scope).
  - Progress is per browser (`localStorage`); no accounts, no sync.
  - The `solved` event can be sent twice for one scramble: solve, roll off, reload, roll back on (accepted; see
    `docs/analytics.md`).
  - The Cloudflare project is still named `cube` (see Next up).
  - No lint step.
- **Out of scope** ("Don't build or change these without asking Viktor:"):
  - The displayed title ("Tadaroll"), the board's look and the rules of the roll (2×2 only, full scrambles, the goal).
  - Deploy config (`wrangler.jsonc`), the Cloudflare project and domain, dependencies, and any backend, accounts or ads.
  - The hint's two steps and their routines.
  - Bringing back anything milestone 2 removed (the 3×3, its drills, the opening, `?debug`) — write it as "anything
    milestone 2 removed (it lives in the tag `tadacube-3x3`)" so the test's 3×3 rule holds.

None of `README.md`, `CLAUDE.md` or `docs/spec.md` may contain: `flatcube`, `drill`/`drills`, `beginner method`,
`?debug`, `learning-full`, `boundaries.test`, `npm link`, `Tadacube`, `Practice sheet`, or "3×3"/"3x3" outside the tag
name `tadacube-3x3`.

### 4. `CLAUDE.md`

- Replace the opening paragraph with one about Tadaroll, starting "Tadaroll is …": a mobile-first web puzzle on a 2×2
  board of cubes, where dragging a row or column rolls every cube in it one place over, to get every cube white side
  up like the goal cube; public, with optional hints that show each roll. (The test checks it starts with
  "Tadaroll is " and says "2×2".)
- "Stack and layout" bullets: bring them up to date so they name every module in `src/roll/` (add `keys.ts`) and
  `src/composables/` (add `useKeys.ts`), and list the components (`TopBar`, `RollBoard`, `RollCube`,
  `ScrambleButton`, `NextButton`, `HintProgress`, `HelpSheet` on `BottomSheet`). Keep the bullet style.
- Nothing else in it changes (commands, deploys and working rules stay word for word).

### 5. `docs/plan.md`

- Milestone 2: `Status: planned` → `Status: done`.
- Milestone 1: add one sentence at the end of its "Proof of concept" paragraph: "The opening was removed by milestone
  2 (Tadaroll); its code is in the tag `tadacube-3x3`." (The test looks for "removed by milestone 2" in section 1.)
  Change nothing else in milestone 1; it's history.

### 6. Statuses and log

- `docs/milestones/02-tadaroll/README.md`: feature 11's `Status:` to `built` when done; this spec's too.
- `docs/log.md`: one line at the top, `- 2026-12-09: Renamed the package to tadaroll and rewrote the README,
  docs/spec.md and CLAUDE.md's opening for Tadaroll; milestone 2 marked done in the plan (PR to follow)` (use the real
  date).

## Design

Docs only, plus `package.json` / `package-lock.json`. Decisions:

- **Lockfile regenerated, not hand-edited** (with the hand-edit fallback above), so `npm ci` in CI matches.
- **`wrangler.jsonc` stays `cube`**: the README decision; the test pins its `name` and `assets` so a rename isn't slipped
  in.
- **The 3×3 is named only through its tag** in the current docs: one rule a test can check, and the tag is the one
  useful pointer to it.
- **Plan status `done`** here rather than after the check: the task said so; the check moves the feature's own status.

## Test plan

`src/docs.test.ts` (new, written; reads files through Vite's `?raw` and `import.meta.glob`, like `src/removed.test.ts`):
- `package.json` and both lockfile `name` fields are `tadaroll`; `wrangler.jsonc` keeps `name: "cube"` and
  `assets: { directory: "./dist" }`; the `deploy` script is unchanged.
- No `*engine*.md` at the repo root.
- `README.md`, `CLAUDE.md`, `docs/spec.md`: none of the stale words above; "3×3"/"3x3" only inside `tadacube-3x3`.
- README: `# Tadaroll` heading, the five commands, no "The engine" section, a "Code layout" section naming every
  non-test file in `src/roll/`, `src/composables/`, `src/components/`.
- CLAUDE.md: the part before the first `##` says "Tadaroll is " and "2×2"; it names every module in `src/roll/` and
  `src/composables/`.
- docs/spec.md: exactly the five sections in order; mentions Tadaroll, 2×2, roll, Scramble, Hints, Next, How to play,
  Shift, localStorage, Umami, `docs/analytics.md`; neither the limits nor Next up names 390×667 or the mouse (both
  fixed on this branch); Out of scope names `wrangler.jsonc`, dependencies, backend and `"Tadaroll"` (with the quotes).
- docs/plan.md: milestone 2 `Status: done`; milestone 1 says "removed by milestone 2".

Run before the change: 16 of 19 fail. The 3 that pass are the deploy config, no root engine docs, and the spec's section order (unchanged headings), which guard what must stay.

Added 2026-12-09 (see Changes), in the same file: the README's Hints paragraph says "only in step 2" and "Whites on
top" and no longer says "a frame round the cubes it changes"; its keyboard paragraph names Shift+arrow, ⌘Z, Ctrl+Z,
N, Enter, ? and Esc; the spec's Hints bullet says "only in step 2"; Next up has no lint item and is numbered 1, 2, …
from 1; the limits keep "No lint step." and add the Safari limit (Safari, iPhone SE, 553px, 35px, shrink, Viktor);
the spec's unit-test line names the real number of test files (counted with `import.meta.glob`); the two component
test headers no longer say tests can't read `style.css`; the log's top line keeps the PR #18 link and names the
short screens, the help sheet, Scramble and the docs. The test count itself is the executor's to write, from the
final `npm test` (an acceptance criterion, not a test).

## Acceptance criteria

- [ ] `npx vitest run src/docs.test.ts` passes; `npm test` and `npm run build` pass.
- [ ] `git diff package-lock.json` shows only the two `name` lines; `git diff wrangler.jsonc index.html src/` shows
      nothing but the new test (and no other `src/` change).
- [ ] `git status` shows no change under `docs/archive/`, `docs/milestones/01-opening/` or `prototypes/`.
- [ ] `grep -rn -i "flatcube\|drill\|?debug\|Tadacube" README.md CLAUDE.md docs/spec.md` prints nothing but lines whose
      only hit is the tag `tadacube-3x3`.
- [ ] Read-through: every feature claim in `docs/spec.md` matches the app at `npm run dev` (http://localhost:5173):
      fixed first scramble, drag rolls, ? opens "How to play", Hints on shows the arrow, frame, Next and progress,
      Shift+arrow rolls, ⌘Z steps back, solving shows Scramble.
- [ ] Feature 11's status in `README.md` here and this spec's are `built`; a line is at the top of `docs/log.md`.
- [ ] (2026-12-09 change) `docs/spec.md`'s "Unit tests: N files, M tests" matches the final `npm test` output exactly;
      `git diff main -- src/components/ScrambleButton.test.ts src/components/NextButton.test.ts` shows only comment
      lines; `docs/log.md` still has exactly one 2026-12-09 line for PR #18, now widened (not a second line).

## Changes

- 2026-12-09: Docs catch up with the `tadaroll-cleanup` branch (PR #18). `README.md`: the frame shows only in step 2
  (round the cubes a half or quarter spin changes; "Whites on top" has none), and the keyboard line adds N (next
  hinted roll), Enter (scramble once solved), ? (help sheet) and Esc (close it), as in `src/roll/keys.ts`.
  `docs/spec.md`: the Hints bullet says the same about the frame; Next up drops "Add a lint step" (CLAUDE.md: don't
  invent one) and is renumbered, "No lint step." stays a known limit; a new known limit: in real Safari on an iPhone
  SE about 553px is left and the hint's last boxes can be cut off by about 35px, fixing it means letting the board
  shrink (needs Viktor's say); the unit-test count is the final `npm test` run's. The header comments of
  `src/components/ScrambleButton.test.ts` and `NextButton.test.ts` no longer say tests can't read `style.css`
  (`src/style.test.ts` does, through `vitest.config.ts`'s `test.css.include`). `docs/log.md`'s top line covers the
  whole branch. Tests: `src/docs.test.ts`.
