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
- Full vs short, the "seen" flag, reduced motion (feature 4): this feature always plays `full`, even with
  `prefers-reduced-motion` (feature 4 adds that; the branch is not merged to `main` until the milestone is done).
- Skip by tap or key (feature 5): taps and keys during the opening simply do nothing. `finish()` exists as the seam.
- Removing `src/demo/` or the `?unfold` route, or changing `src/main.ts` (feature 6). `UnfoldDemo.vue` stays as it is.
- No engine change (`flatcube`); import only through `flatcube`, `flatcube/board`, `flatcube/vue`. No new
  dependencies (there is no DOM test environment or `@vue/test-utils`; the component is checked by hand).
- No analytics event for the opening.

## Behavior

1. **Plays on load.** On every page load of the app (not `?unfold`), the full opening (`OPENINGS.full.ms`, 6400 ms)
   plays over the board, drawn from `frameAt(board.state, board.view, ms, 'full')`, in exactly the box the board
   occupies (same sizing as `CubeBoard`, as `UnfoldDemo.vue` does it).
2. **Handover.** The live board is laid out underneath from the start (so nothing around it moves) but hidden. When
   `ms` reaches the duration the overlay is removed and the board shown in the same frame; the board's state and view
   are the ones the opening drew (solved, `IDENTITY` at load), so the last frame and the board coincide (feature 1
   tests that `frameAt` at the end is the board exactly).
3. **Input blocked while playing.** From the first render until the end:
   - the board takes no pointer input: no drag turns, no tap rolls (it is hidden and `inert`);
   - keys do nothing: `attachKeyboard`'s `enabled` returns false;
   - the top bar's Practice, Scramble and logo buttons stay visible, look as usual, and ignore clicks (no sheet opens,
     no scramble, no start over). They carry `aria-disabled="true"` while blocked.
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
  version: Readonly<Ref<OpeningVersion>>   // 'full' until start() says otherwise
  ms: Readonly<Ref<number>>                // clamped to [0, OPENINGS[version].ms]
  playing: ComputedRef<boolean>            // true from creation until the end (or finish())
  typed: ComputedRef<number>               // typedAt(version, ms): feature 3's seam
  start(version: OpeningVersion, now: number): void
  tick(now: number): void
  finish(): void
}
export function createOpening(): OpeningPlayer
export function useOpening(): OpeningPlayer   // the same instance every call
```

- Created with `playing` true and `ms` 0, so the app is blocked from its very first render, before the component has
  mounted and started the clock. (Decision: blocking before `start` rather than after avoids a gap where a fast tap
  or key could get through.)
- `start(version, now)`: only the first call per instance counts (and none after `finish()`); sets `version` and the
  start time, `ms` 0. Later calls are ignored: this is what makes it once per page load.
- `tick(now)`: ignored before `start` and after the end; sets `ms` to the clamped elapsed time; when it reaches the
  duration the opening ends.
- `finish()`: `ms` to the version's duration and ended. Called before `start`, the opening never plays (feature 4's
  reduced motion); during it, it is the skip (feature 5).
- Keep `ms`/`version` writable only through these functions (return them `readonly` or as refs typed `Readonly<Ref>`).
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
- Frame: `computed(() => frameAt(board.state.value, board.view.value, opening.ms.value, opening.version.value))`
  (from `../board`, `../opening`).
- Clock: `onMounted` calls `opening.start('full', performance.now())` (feature 4 will choose the version here) and
  runs a `requestAnimationFrame` loop calling `opening.tick(now)` while `opening.playing`; `onBeforeUnmount` cancels
  it. If the opening has already ended (a remount), it starts nothing.

### `src/App.vue`

- `<CubeOpening><CubeBoard :board="board" :debug="debug" @turn="playerTurn" @drag="hideUndo" /></CubeOpening>` in
  place of the bare `CubeBoard`, between `MoveBadge` and `UndoButton`. The stage's layout must not change: the board
  is the same size and in the same place as before this feature, during and after the opening.
- Keyboard: `enabled: () => !sheets.current.value && !opening.playing.value`.

### `src/components/TopBar.vue`

- Read `useOpening().playing`. `onLogo`, the Scramble and Practice handlers return at once while it is true (wrap the
  two inline handlers in functions). Each of the three buttons gets `:aria-disabled="playing || undefined"`. No
  `disabled` attribute and no style change: the decision is that they stay visible as usual.
- The drill status button needs no guard (no drill can exist during the opening).

### Docs

- `docs/log.md`: one line at the top (date, what changed, PR link).
- This folder's `README.md`: the workflow sets feature 2's `Status:`.
- `docs/spec.md` is not changed yet (feature 6 describes the opening as a current feature).

## Test plan

`src/composables/useOpening.test.ts` (Vitest, node, no DOM; imports no `node:*`, so it stays in the build's
type-check and needs no `exclude` entry in `tsconfig.app.json`):

- Blocks from creation: `playing` true, `ms` 0, version `full`, `typed` 0; ticks before `start` are ignored.
- Follows the clock from `start`; still playing 1 ms before the end, not playing at the end; `ms` clamped to the
  duration on a late tick and to 0 on a backwards clock; stays ended.
- `typed` follows `typedAt` (2 at the second beat, 4 at the end); a `short` start plays and ends on its own duration.
- Once per load: a second `start` neither restarts nor changes version; `start` after the end does nothing.
- `finish` jumps to the end mid-opening (`typed` 4); `finish` before `start` means it never plays.
- `useOpening()` returns the same shared refs each call.

The component, App and TopBar wiring are checked by hand (no DOM test environment; adding one is a dependency
change).

## Acceptance criteria

- [ ] `npx vitest run src/composables/useOpening.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `src/composables/useOpening.ts` and `src/components/CubeOpening.vue` exist as above; `App.vue` and `TopBar.vue`
      wired as above; `src/main.ts`, `src/demo/` and `flatcube` untouched.
- [ ] Manual, `npm run dev`, `http://localhost:5173/` (phone width in devtools and desktop width):
  - the opening plays (spin, rise, lid, dive, morph) over the board's box, and the live board takes over without any
    shift or flicker; the move badge row, Undo row and top bar don't move;
  - during the opening: dragging or tapping the board, pressing arrow keys or turn letters, and clicking Practice,
    Scramble and the logo do nothing (no sheet, no turn, no roll, no scramble);
  - right after it: a drag turns, a tap on a side rolls, a key turns, Practice opens its sheet, Scramble scrambles;
  - tap the logo (start over), start a drill from Practice: the opening does not play again; a reload plays it again;
  - `http://localhost:5173/?unfold` still behaves as before.
- [ ] `docs/log.md` has its line.

## Open questions (defaults chosen)

- Reduced motion before feature 4: plays the full opening anyway (feature 4 owns it; nothing ships to `main` before).
- Top bar buttons while blocked: `aria-disabled` plus an early return, no visual change and no `disabled` attribute
  (keeps their look, per the decision that they "show from the start").
- Blocking starts at creation of the shared state, not at `start`, so there is no unblocked gap before mount.
