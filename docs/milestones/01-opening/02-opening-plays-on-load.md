# Opening plays on load

Status: done

Milestone 1 "Opening", feature 2. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening". Feature 1 (`src/opening.ts`, done) gives every frame.

## Goal

When the app loads, the full opening plays over the board, drawn by a component of its own in `App.vue`; when it ends
the live board, already in place underneath, takes over with no jump. Until then the board, the keyboard and the top
bar's buttons ignore input. A small shared state, `useOpening`, says whether the opening is playing and how far it is,
so the top bar (and features 3–5) can read it.

## Non-goals

- The typed title (feature 3): the top bar still shows the plain "Tadacube" logo throughout. `useOpening` exposes
  `typed` for it, but nothing renders it yet.
- Reduced motion (feature 4): this feature always plays the opening, even with `prefers-reduced-motion` (feature 4
  adds that; the branch is not merged to `main` until the milestone is done).
- Skip by tap or key (feature 5): taps and keys during the opening simply do nothing. `finish()` exists as the seam.
- Removing `src/demo/` or the `?unfold` route, or changing `src/main.ts` (feature 6). `UnfoldDemo.vue` stays as it is.
- No engine change (`flatcube`); import only through `flatcube`, `flatcube/board`, `flatcube/vue`. No new
  dependencies (there is no DOM test environment or `@vue/test-utils`; the component is checked by hand).
- No analytics event for the opening.

## Behavior

1. **Plays on load.** On every page load of the app (not `?unfold`), the full opening (`OPENING.ms`, 6400 ms)
   plays over the board, drawn from `frameAt(board.state, board.view, ms)`, in exactly the box the board
   occupies (same sizing as `CubeBoard`, as `UnfoldDemo.vue` does it).
2. **Handover.** The live board is laid out underneath from the start (so nothing around it moves) but hidden. When
   `ms` reaches the duration the overlay is removed and the board shown in the same frame; the board's state and view
   are the ones the opening drew (solved, `IDENTITY` at load), so the last frame and the board coincide (feature 1
   tests that `frameAt` at the end is the board exactly).
3. **Input blocked while playing.** From the first render until the end:
   - the board takes no pointer input: no drag turns, no tap rolls (it is hidden and `inert`);
   - keys do nothing: `attachKeyboard`'s `enabled` returns false;
   - the top bar's logo stays visible (it shows the title typing in, feature 3), looks as usual and ignores clicks (no
     start over); it carries `aria-disabled="true"` while blocked;
   - Practice and Scramble are hidden: they keep their place in the row (`visibility: hidden`, so the title and the row
     don't move when they appear), which also makes them unclickable, unfocusable and hidden from assistive tech. They
     carry no `aria-disabled`. They appear, with no fade, in the same frame the opening ends or is skipped (feature 5),
     and with no opening (reduced motion, feature 4) they show from the first render.
   The same inputs straight after the end work as before.
4. **Once per page load.** Starting over from the logo, starting a drill, opening a sheet, or anything else in the
   same page load never plays it again. Only a reload does.
5. **Clock.** Time is `performance.now()` minus the start time, clamped to `[0, duration]`. A late frame (e.g. a tab
   hidden mid-opening) just jumps to the end and ends it.
6. Undo, Hint and the move badge need nothing: no turns can be made during the opening, so they never show.

## Design

### `src/composables/useOpening.ts` (new)

Plain Vue reactivity, no DOM, no `requestAnimationFrame` (the component drives the clock), so it is testable as pure
TS. A factory for tests and a module-level singleton for the app, like `useSheets`.

```ts
export interface OpeningPlayer {
  ms: Readonly<Ref<number>>                // clamped to [0, OPENING.ms]
  playing: ComputedRef<boolean>            // true from creation until the end (or finish())
  typed: ComputedRef<number>               // typedAt(ms): feature 3's seam
  start(now: number): void
  tick(now: number): void
  finish(): void
}
export function createOpening(): OpeningPlayer
export function useOpening(): OpeningPlayer   // the same instance every call
```

- Created with `playing` true and `ms` 0, so the app is blocked from its very first render, before the component has
  mounted and started the clock. (Decision: blocking before `start` rather than after avoids a gap where a fast tap
  or key could get through.)
- `start(now)`: only the first call per instance counts (and none after `finish()`); sets the start time, `ms` 0. Later calls are ignored: this is what makes it once per page load.
- `tick(now)`: ignored before `start` and after the end; sets `ms` to the clamped elapsed time; when it reaches the
  duration the opening ends.
- `finish()`: `ms` to the duration and ended. Called before `start`, the opening never plays (feature 4's
  reduced motion); during it, it is the skip (feature 5).
- Keep `ms` writable only through these functions (return them `readonly` or as refs typed `Readonly<Ref>`).
- Doc comment on the file explaining why the state is shared (top bar, keyboard, later the title and skip).

### `src/components/CubeOpening.vue` (new)

Wraps the board with a default slot and draws the opening over it; App passes the `CubeBoard` in.

- Template: a `.stack` grid (one cell); the slot inside a `<div :class="{ waiting: playing }" :inert="playing">`; the
  overlay `<svg v-if="playing" :viewBox="VIEW_BOX" :style="fit" class="opening" aria-hidden="true">` drawing plates
  and shapes exactly as `UnfoldDemo.vue` does (copy its plate/shape markup and styles; `.waiting { visibility:
  hidden }`, `.opening { pointer-events: none; overflow: visible; width: 100%; display: block }`).
- Sizing: the same `fit` object as `UnfoldDemo.vue`/`CubeBoard` (`ROOM = '128px'`, `VIEW_BOX`, `BOARD_BOUNDS`,
  `PLATE_HALF`), with a comment that it must stay in step with `CubeBoard`'s. The `.stack` must not be a size
  container, so `cqw`/`cqh` still resolve against App's `.stage` like the board's own. `.stack { display: grid; flex:
  none }`, `.stack > * { grid-area: 1 / 1 }`.
- Frame: `computed(() => frameAt(board.state.value, board.view.value, opening.ms.value))`
  (from `../board`, `../opening`).
- Clock: `onMounted` calls `opening.start(performance.now())` and
  runs a `requestAnimationFrame` loop calling `opening.tick(now)` while `opening.playing`; `onBeforeUnmount` cancels
  it. If the opening has already ended (a remount), it starts nothing.

### `src/App.vue`

- `<CubeOpening><CubeBoard :board="board" :debug="debug" @turn="playerTurn" @drag="hideUndo" /></CubeOpening>` in
  place of the bare `CubeBoard`, between `MoveBadge` and `UndoButton`. The stage's layout must not change: the board
  is the same size and in the same place as before this feature, during and after the opening.
- Keyboard: `enabled: () => !sheets.current.value && !opening.playing.value`.

### `src/components/TopBar.vue`

- Read `useOpening().playing`. `onLogo`, the Scramble and Practice handlers return at once while it is true (wrap the
  two inline handlers in functions; keep the guards, they cost nothing). The logo gets
  `:aria-disabled="playing || undefined"`, no `disabled` attribute and no style change.
- Scramble and Practice get `:class="{ waiting: playing }"` with a scoped `.waiting { visibility: hidden }` (the same
  name and rule `CubeOpening.vue` uses for the board) and drop their `aria-disabled`. Keep `canScramble`'s `v-if` as is
  (Scramble is in the row whenever it would be after the opening, so its slot is reserved too). Not `v-if`/`v-show`
  on `playing` (they'd collapse the row and shift the title), not `opacity: 0` (still clickable and announced). No
  transition: the board cuts in at the end, the buttons do too. Update the comment above the handlers.
- The drill status button needs no guard (no drill can exist during the opening).

### Docs

- `docs/log.md`: one line at the top (date, what changed, PR link).
- This folder's `README.md`: the workflow sets feature 2's `Status:`.
- `docs/spec.md` is not changed yet (feature 6 describes the opening as a current feature).

## Test plan

`src/composables/useOpening.test.ts` (Vitest, node, no DOM; imports no `node:*`, so it stays in the build's
type-check and needs no `exclude` entry in `tsconfig.app.json`):

- Blocks from creation: `playing` true, `ms` 0, `typed` 0; ticks before `start` are ignored.
- Follows the clock from `start`; still playing 1 ms before the end, not playing at the end; `ms` clamped to the
  duration on a late tick and to 0 on a backwards clock; stays ended.
- `typed` follows `typedAt` (2 at the second beat, 4 at the end).
- Once per load: a second `start` doesn't restart it; `start` after the end does nothing.
- `finish` jumps to the end mid-opening (`typed` 4); `finish` before `start` means it never plays.
- `useOpening()` returns the same shared refs each call.

`src/components/TopBar.test.ts` (Vitest, node; renders `TopBar.vue` to a string with `vue/server-renderer`, which
ships with `vue`, so no new dependency; `vitest.config.ts` adds `@vitejs/plugin-vue` so tests can import `.vue`):
while the shared opening plays, Practice and Scramble are rendered (their place kept) with the `waiting` class and no
`aria-disabled`, and the logo is not `waiting` and is `aria-disabled="true"`; after `finish()` neither button is
`waiting`. The tests share the module's one opening, so they run in file order. They find a button by its text without
building a regular expression from a variable: one literal regex matches every `<button …>…</button>` and the
captured text, trimmed, is compared to the label with `===`. (CI runs Semgrep `p/default` with `--error`, whose
`detect-non-literal-regexp` rule flags `new RegExp(` with a variable; the rule here is to fix its findings, not to
silence them with `nosemgrep`.)

The component and App wiring, and that `.waiting` really hides the buttons without moving the row, are checked by
hand / headless.

## Acceptance criteria

- [ ] `npx vitest run src/composables/useOpening.test.ts src/components/TopBar.test.ts` passes without editing the
      tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `src/composables/useOpening.ts` and `src/components/CubeOpening.vue` exist as above; `App.vue` and `TopBar.vue`
      wired as above; `src/main.ts`, `src/demo/` and `flatcube` untouched.
- [ ] Manual, `npm run dev`, `http://localhost:5173/` (phone width in devtools and desktop width):
  - the opening plays (spin, rise, lid, dive, morph) over the board's box, and the live board takes over without any
    shift or flicker; the move badge row, Undo row and top bar don't move;
  - during the opening: dragging or tapping the board, pressing arrow keys or turn letters, and clicking the logo do
    nothing (no sheet, no turn, no roll, no start over); Practice and Scramble can't be seen, and Tab can't reach them;
  - headless (Playwright, 390 px wide, `reducedMotion` unset, fresh context): at 2 s, `getComputedStyle` of the
    Practice and Scramble buttons gives `visibility: hidden`, and their `boundingBox()` equals the one read after the
    opening ends (at 7 s, when both are `visible`); the logo's whole box (x, y, width, height) equals its final one
    too (changed 2026-12-07: "Tada"'s space is held from the start and the word is "cube" throughout, so nothing
    changes the width; feature 3); with `reducedMotion: 'reduce'` both are `visible` at once;
  - right after it: a drag turns, a tap on a side rolls, a key turns, Practice opens its sheet, Scramble scrambles;
  - tap the logo (start over), start a drill from Practice: the opening does not play again; a reload plays it again;
  - `http://localhost:5173/?unfold` still behaves as before.
- [ ] `docs/log.md` has its line.
- [ ] No `RegExp(` with a non-literal argument anywhere under `src/`: `grep -rnE "RegExp\(" src` prints nothing;
      the TopBar tests pass with the same assertions.

## Open questions (defaults chosen)

- Reduced motion before feature 4: plays the full opening anyway (feature 4 owns it; nothing ships to `main` before).
- Top bar buttons while blocked: the logo gets `aria-disabled` plus an early return, no visual change and no
  `disabled` attribute. Practice and Scramble are hidden with `visibility: hidden` instead (changed 2026-12-07, below).
- Practice and Scramble appear at once at the end, no fade (the board cuts in the same way).
- Blocking starts at creation of the shared state, not at `start`, so there is no unblocked gap before mount.

## Changes

- 2026-12-07: Practice and Scramble stay hidden (keeping their place, so nothing shifts) until the opening ends or
  is skipped, instead of showing as usual and ignoring taps.
- 2026-12-07: Every load plays the full opening (Viktor: the short version didn't work visually), so the short
  version and the version argument go; see `04-short-opening.md`.
- 2026-12-07: The logo's width no longer grows during the opening ("Tada"'s space is held and the word is "cube"
  throughout, feature 3), so the headless check compares its whole box from the first frame.
- 2026-12-07: Semgrep (`detect-non-literal-regexp`) flagged the TopBar test's `button` helper for building a
  `RegExp` from the label; it now matches buttons with one literal regex and compares their text to the label.
