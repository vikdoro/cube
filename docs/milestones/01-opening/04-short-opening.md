# Full opening on every load

Status: done

Milestone 1 "Opening", feature 4. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening". Feature 1 (`src/opening.ts`) gives the timeline and title beats;
feature 2 (`useOpening`, `CubeOpening.vue`) plays it; feature 3 types the title; feature 5 skips it.

The file keeps its old name (`04-short-opening.md`) so links to it hold; the feature was "Short opening after the
first visit" until 2026-12-07 (see Changes).

## Goal

Every page load plays the full opening (about 6.4 s); nothing about it is remembered between visits. With
`prefers-reduced-motion: reduce` there is no opening: the board and "Tadacube" are there from the first render and
take input at once.

The short version (about 1.5 s on later visits) and the `opening` = `{ "seen": true }` flag in `localStorage` that
chose it are removed (Viktor, 2026-12-07: "always display full animation … i don't think the current shortened
animation works visually"). This is dead-code removal: nothing else about the opening changes.

## Non-goals

- An option to turn the opening off (backlog; Viktor: "we will stop it altogether later with an option").
- Any change to the full timeline, its frames, its beats, the title's look or how letters type in (a separate finding
  reworks the title's beats next; don't anticipate it), the input block, or the skip (feature 5).
- Clearing `opening` keys already stored in players' browsers: they are ignored, never read, written or removed.
- Reacting to reduced motion switched on or off mid-visit (read once, at load, as before).
- No new dependencies, no engine change.

## Behavior

1. **Every load**, first visit or not, whatever is stored under `opening`: the full opening plays from "cube", as
   features 2 and 3 describe it, and ends at 6400 ms (or on a skip).
2. **Nothing remembered**: the opening never reads or writes `localStorage`. An `opening` key left by the old version
   (`{"seen":true}` or anything else) is ignored and left as it is. Blocked or missing storage makes no difference.
3. **Reduced motion** (`prefers-reduced-motion: reduce` at load): no opening, unchanged. From the first render the
   board is visible and live (no `.waiting`, no `inert`, no overlay `svg`), the top bar shows the plain "Tadacube"
   logo button, and the board, keyboard, logo, Scramble and Practice take input at once.
4. Unchanged: once per page load (not on start over or a drill); the input block while it plays; a tap, click or key
   skips it (feature 5).

## Design

Remove the version concept everywhere: with one version left, the `OpeningVersion` type, every `version` argument,
the `version` ref, the `typed` start count and the per-letter `types` flag are all dead.

### `src/opening.ts`

```ts
export interface Opening { ms: number; beats: readonly number[] }
export const OPENING: Readonly<Opening> = { ms: 6400, beats: [3300, 3520, 5900, 6120] }
export function frameAt(state: CubeState, view: View, ms: number): Frame
export function typedAt(ms: number): number                 // beats at or before ms, 0–4
export interface TitleLetter { char: string; key: number }   // no `types`
export function titleAt(ms: number): Title                  // letters: first typedAt(ms) of "Tada"; word as before
```

- Delete `OpeningVersion`, `OPENINGS` (and the `OPENING` stub that aliases it), the `typed` field, the short branch
  of `poseAt` (which becomes `poseAt(ms)`, clamping to `[0, OPENING.ms]`), and the comments about the short version
  (file header, above `OPENINGS`/`poseAt`, `TitleLetter`). The full pose, frames and beats are byte-for-byte as now.

### `src/composables/useOpening.ts`

```ts
export interface OpeningPlayer {
  ms; playing; typed; title       // as now, computed from ms alone
  start: (now: number) => void    // was (version, now)
  tick; finish                    // as now
}                                 // no `version`
export interface OpeningSetup { reducedMotion: boolean }   // no `seen`, no `markSeen`
export function createOpening(setup: Partial<OpeningSetup> = {}): OpeningPlayer
```

- Delete `chooseOpening`. With `reducedMotion` the opening is over at creation exactly as now (`ms` at the end,
  `playing` false, `typed` 4, "Tadacube"; later `start`/`tick` do nothing); otherwise it plays from creation as now.
- Delete the `markSeen` call and the `started` flag that existed only for it; keep `began` (stops a second `start`
  and a `start` after `finish()`). `end()` just sets `ms` to `OPENING.ms` and ends. Unknown setup keys (e.g. an old
  `seen`) are ignored.
- The shared instance: `createOpening({ reducedMotion: prefersReducedMotion() })`; drop the `../storage` import.
- Update the doc comments that mention the version, "seen" or `04-short-opening.md`'s old behaviour.

### `src/storage.ts`

- Delete `loadOpeningSeen`, `saveOpeningSeen` and the `OPENING` key constant. Nothing else changes.

### `src/components/CubeOpening.vue`

- `frameAt(board.state.value, board.view.value, opening.ms.value)`; `onMounted` calls `opening.start(performance.now())`;
  update the comment above it (no version is chosen). Nothing else changes.

### `src/components/TopBar.vue`

- The letter span's class becomes static `class="letter types"` (was `:class="{ letter: true, types: l.types }"`);
  every letter already had `types` true in the full version, so nothing looks different.

### Docs (already done with this spec)

`docs/plan.md` milestone 1, `docs/spec.md`, `docs/backlog.md` and this folder's `README.md` were updated alongside
this spec; the executor only checks they agree with the code, and updates the test count in `docs/spec.md`'s
"Unit tests" line (now "17 files, 175 tests"; `src/storage.test.ts` goes) to what `npm test` reports.

## Test plan

Vitest, node environment, no DOM.

- `src/opening.test.ts`: `OPENING` is `{ ms: 6400, beats: [...] }`; no `OPENINGS` export, `frameAt` takes 3
  arguments, `typedAt` and `titleAt` 1; the frame and title tests run on the one timeline (the short-version tests
  are gone); the end title's letters are `{ char, key }` only.
- `src/composables/useOpening.test.ts`: every test calls `start(now)`; no `chooseOpening`, `start` takes 1 argument,
  no `version` on the player; `createOpening({ seen: true } as never)` still plays the full opening from "cube" to
  6400 ms; reduced motion is over from creation; the shared `useOpening()` loaded fresh (`vi.resetModules`) with
  `localStorage` holding `opening` = `{"seen":true}` plays the full opening from "cube" and writes nothing; `../storage`
  has no `loadOpeningSeen`/`saveOpeningSeen`. The old "remembering it was seen" tests are gone.
- `src/storage.test.ts`: deleted (it only tested the seen flag).

## Acceptance criteria

- [ ] `npx vitest run src/opening.test.ts src/composables/useOpening.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `grep -rnE "OpeningVersion|OPENINGS|'short'|OpeningSeen|markSeen|chooseOpening|l\.types" src --exclude='*.test.ts'`
      finds nothing.
- [ ] Outside the tests, only `src/opening.ts`, `src/composables/useOpening.ts`, `src/storage.ts`,
      `src/components/CubeOpening.vue` and `src/components/TopBar.vue` change; `src/openingSkip.ts`, `App.vue` and
      `flatcube` untouched.
- [ ] Headless (Playwright, `npm run dev`, `http://localhost:5173/`, 390 px wide; real waits, not a fake clock):
  - fresh context: title "cube" at 1 s, `svg.opening` present at 3 s, gone and the title "Tadacube" after 6.6 s;
    `localStorage.getItem('opening')` is `null` afterwards;
  - context seeded with `opening` = `{"seen":true}`: exactly the same (title "cube" at 0.3 s and 1 s, `svg.opening`
    at 3 s), and the stored value is still `'{"seen":true}'` afterwards;
  - reload after the opening ends, and reload after a skip: the full opening plays again ("cube" at 1 s);
  - a tap at 2 s still skips (no `svg.opening` within a frame, title "Tadacube", the board not rolled);
  - `reducedMotion: 'reduce'`: at the first screenshot (≤ 100 ms) no `svg.opening`, the board visible, the plain
    `button.logo` "Tadacube"; a drag at 200 ms turns the board;
  - no page errors or console errors in any of the above.

## Open questions (defaults chosen)

- Old stored `opening` keys are ignored, not removed: removing them would mean the opening touching storage again for
  a one-off cleanup of a few bytes.
- The file keeps its name so links hold; only its heading and the README's feature title change.
- The version concept goes entirely rather than leaving `OpeningVersion = 'full'`: a one-member type and an unused
  argument would be dead code.

## Changes

- 2026-12-07: Every load plays the full opening (Viktor: "always display full animation … i don't think the current
  shortened animation works visually"); the short version and the "seen" flag that chose it are removed, and stored
  `opening` keys are ignored. Was "Short opening after the first visit": first visit full, later visits the 1.5 s
  short version, remembered by `opening` = `{ "seen": true }`.
- 2026-12-07: The title reads lower-case "cube" from the start (feature 3), so the checks expect "cube", not "Cube".
