# Keyboard

Status: done

Milestone 2 "Tadaroll", feature 9. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll", the **Keyboard** decision. It builds on features 4 (`useRoll`,
`RollBoard`), 6 (`scramble`, which guards itself), 7 (the app's `help` flag, `BottomSheet`'s native `<dialog>`) and 8
(`next`, `stepBack`, the `<svg class="guide">` on the board). The 3×3 app's keyboard (flatcube's
`src/vue/keyboard.ts`, used by the `tadacube-3x3` tag's `App.vue`) set the conventions kept here: a pure
`keyAction` plus a listener on an injected target, ⌘Z / Ctrl+Z checked before the "any modifier means no" rule, and
`preventDefault` only for keys that act.

## Goal

Play the whole game from a keyboard. A selected cube is shown with a thin white outline; the arrow keys move it,
Shift and an arrow roll its row or column, ⌘Z / Ctrl+Z steps back, N makes the hinted roll, Enter scrambles once
solved, ? opens (and closes) the help sheet, Esc closes it. The outline is a keyboard thing only: it shows once an
arrow is used and hides again on a touch or click.

There is **no Undo button** (plan decision): ⌘Z / Ctrl+Z is the only way to step back, so nothing on screen calls
`stepBack` and none is added.

## Non-goals

- No Undo or step-back button, no on-screen list of keys, no keys line in the help sheet (see Open questions).
- No change to `src/roll/model.ts`, `hints.ts`, `save.ts`, `drag.ts`, `useRoll.ts` (only its header comment),
  `BottomSheet.vue`, `HelpSheet.vue`, `TopBar.vue`, `NextButton.vue`, `ScrambleButton.vue`, `HintProgress.vue`,
  `RollCube.vue`, `analytics.ts`, `main.ts`, `docs/spec.md`, `package.json`, `wrangler.jsonc`.
- Esc is not handled by this feature: the native `<dialog>` already closes on Esc (feature 7). Esc with no sheet
  open does nothing (it doesn't hide the outline).
- The selection is not saved; a reload starts it hidden on the top-left cell.
- No screen-reader announcement of the outline (the board's label is unchanged).
- No analytics (feature 10).

## Behavior

### The selection

- The selection is a **cell** (0 top left, 1 top right, 2 bottom left, 3 bottom right), not a cube. It starts on
  cell 0, **hidden**.
- **Shown** after any arrow key (with or without Shift) while the sheet is closed. The first arrow while hidden only
  shows the outline where it was (cell 0 at first) and does nothing else, with or without Shift: you never roll a
  row or column you can't see marked.
- While shown, an arrow moves it one cell that way, **wrapping** at the edge (on the 2×2, Right from cell 1 goes to
  cell 0). Why: the board itself wraps (a roll pushes the edge cube round to the far side), and on a 2×2 a wrap means
  every arrow press visibly does something rather than sometimes nothing.
- It **stays on its cell** when its row or column rolls; it doesn't follow the cube that was in it. Why: the outline
  marks which row and column the keys act on, like a cursor on a grid. Staying put keeps that steady while the cubes
  glide under it: Shift+Right then Shift+Left is exactly undone on the same row, and a run of Shift+arrows works on
  fixed lines. Following would move the target sideways after every row roll (a column roll moves it up or down), so
  the next Shift+arrow would act on a line the player didn't choose.
- **Hidden** again on any `pointerdown` anywhere (a touch or mouse press), keeping its cell; the next arrow shows it
  there. The other keys (N, ⌘Z, Enter, ?) neither show nor hide it.

### The keys

All on `keydown` on the document. "Acts" means the key does its thing and `preventDefault()` is called; any key that
doesn't act is left to the browser (no `preventDefault`).

| Key | Does |
| --- | --- |
| ← → ↑ ↓ | Moves the outline (or first shows it) |
| Shift + ← → | Rolls the outlined cell's row: → is `r<row>+`, ← is `r<row>-` |
| Shift + ↑ ↓ | Rolls the outlined cell's column: ↓ is `c<col>+`, ↑ is `c<col>-` |
| ⌘Z, Ctrl+Z | Steps back one roll (`useRoll.stepBack`); held down it keeps stepping back |
| N (n or N) | Makes the next hinted roll (`useRoll.next`) |
| Enter | Scrambles (`useRoll.scramble`) |
| ? | Opens the help sheet, or closes it if open |
| Esc | Nothing here; the open sheet closes itself (native `<dialog>`) |

Rules, in order:

1. **Typing**: if the event's target is an `INPUT`, `TEXTAREA`, `SELECT` or content-editable element, nothing acts
   (none exist today; the guard is the 3×3 app's convention).
2. **⌘Z / Ctrl+Z**: `metaKey` or `ctrlKey`, no `shiftKey`, no `altKey`, `key` is `z` or `Z` → step back (unless the
   sheet is open). Repeats allowed. Shift+⌘Z (redo) and ⌥⌘Z do nothing.
3. **Other modifiers**: any other key with `metaKey`, `ctrlKey` or `altKey` does nothing, so ⌘R, ⌘←, ⌥-arrows and
   the like stay the browser's. Shift alone is fine.
4. **Sheet open**: only `?` acts (it closes the sheet). Arrows, Shift+arrows, ⌘Z, N and Enter do nothing and are
   left to the browser (so arrows and Enter work in the sheet as the browser makes them). Esc is the dialog's.
5. `?` is matched by `key === '?'`, with or without Shift (the Shift it needs depends on the layout). Not on repeat.
6. **Enter on a focused button**: when the target is a `BUTTON` or `A`, Enter is left to it (no scramble, no
   `preventDefault`), so it is never pressed twice: e.g. after the sheet closes, focus returns to the ?, and Enter
   reopens the sheet as a focused button should. Enter doesn't act on repeat either. The other keys act on a focused
   button as anywhere. Space is never mapped, so it always stays the focused button's.
7. **N with Hints off or the board solved**: `useRoll.next` does nothing without a hint (feature 8), so N does
   nothing visible. It still counts as acting (`preventDefault`), which is harmless as N has no browser meaning.
   N doesn't turn Hints on.
8. **Enter before solved**: `useRoll.scramble` does nothing unless the board is solved (feature 6). Same as N.
9. **Stepping back past the scramble does nothing**: `useRoll.stepBack` does nothing with no roll since the
   scramble (feature 8), and a new scramble starts the count again (feature 6); after a solve, rolling on starts a new
   count too (model, feature 1). So ⌘Z never goes back past a scramble or a solve that was rolled on from.

### On the board

`RollBoard` takes one more optional prop, `selected?: number | null` (a cell; null or absent draws nothing). When it
is a number, the `<svg class="guide">` is drawn (its `v-if` becomes `arrow || frame?.length || selected != null`)
and in it, **after the frame rects and before the arrow paths**, one
`<rect class="sel" x y width height rx fill="none" stroke="var(--fg)" stroke-width="0.8">` from `selBox(cell)`. The
arrow and frame are drawn exactly as before. The outline doesn't animate: it jumps to its new cell (as the arrow and
frame do in feature 8).

`selBox(cell)` (`src/roll/geometry.ts`): `frameBox(cell)` grown by 0.6 on every side: `x - 0.6`, `y - 0.6`,
`size + 1.2`, `r + 0.6`, rounded to 3 decimals like `frameBox`. With the 0.8 stroke the outline reaches 1.0 outside
the cube, which is exactly where the next cube's hint frame (1.4 wide, centred on its edge, 1.7 away) starts, so the
two never overlap; and it stays inside the board's 0–100 box (the cube's edge is 1.85 in), so `overflow: hidden`
doesn't clip it. White, not blue, so it doesn't read as part of the hint.

## Design

- **`src/roll/keys.ts`** (new, pure, no Vue; the stub is in place, replace every body). Exports, as stubbed:
  - `type Arrow`, `ARROWS`, `type KeyAction` (`select { cell }`, `roll { id }`, `back`, `next`, `scramble`, `help`),
    `type Key` (`key`, `shiftKey`, `metaKey`, `ctrlKey`, `altKey`, `repeat`), `interface KeyState` (`selected`,
    `shown`, `sheet`, `onButton`).
  - `moved(cell, arrow): number`: one cell that way, wrapping, using `SIZE` from the model.
  - `lineRoll(cell, arrow): MoveId`: the row (`Math.floor(cell / SIZE)`) for ←/→, the column (`cell % SIZE`) for
    ↑/↓; `+` for → and ↓, `-` for ← and ↑.
  - `keyAction(e, s): KeyAction | null`: rules 2–6 above (typing is the listener's). A hidden outline makes every
    arrow `{ type: 'select', cell: s.selected }`.
  - `focusKind(target): 'typing' | 'button' | null`: from `tagName` / `isContentEditable` on any object (tests pass
    plain objects; null, undefined and `{}` give null).
  - `attachKeys({ target = document, state, onAction, onPointer }): () => void`: `keydown` → typing: return;
    `keyAction(e, { ...state(), onButton: focusKind(e.target) === 'button' })`; if an action, `preventDefault()` then
    `onAction`. `pointerdown` → `onPointer?.()`. The returned function removes both listeners. `state()` is read at
    every key. Don't use `window`; `document` only as the default target.
- **`src/composables/useKeys.ts`** (new; the stub is in place): `createKeys(player, help): Keys` with `player` the
  `roll`, `stepBack`, `next`, `scramble` of a `RollPlayer` and `help` the app's sheet flag. Holds the cell
  (`ref(0)`) and whether it shows (`ref(false)`), hands out `selected` as a read-only computed (`shown ? cell : null`).
  `attach(target?)` calls `attachKeys` with `state: () => ({ selected: cell, shown, sheet: help.value })`, and
  dispatches: `select` → cell = it, shown = true; `roll` → `player.roll(id)`; `back` → `player.stepBack()`; `next` →
  `player.next()`; `scramble` → `player.scramble()`; `help` → `help.value = !help.value`. `onPointer` → shown =
  false. Returns `attachKeys`'s detach. No lifecycle hooks inside (so it is testable without mounting); the app
  attaches it.
- **`src/App.vue`**: `const { selected, attach } = createKeys(useRoll(), help)` (taking `stepBack` is not needed in
  the app itself); `onMounted(() => { detach = attach() })`, `onBeforeUnmount(() => detach?.())`; pass
  `:selected="selected"` to `RollBoard`. Update the top comment (the keyboard and its outline). Note: the app takes
  `useRoll()` once already; call it again for `createKeys` (it is shared, so it is the same object). Keep the existing
  `const { … } = useRoll()` line as it is: the feature 7 and 8 tests in `App.test.ts` look for the destructure on the
  `= useRoll()` line, so `const player = useRoll()` and destructuring from `player` fails them.
- **`src/components/RollBoard.vue`**: the `selected` prop, the `v-if`, the `<rect class="sel">` between the frame
  and the arrow; extend the guide's comment. The board test compares the guide's markup with and without `selected`,
  so the absent outline must leave nothing behind: a plain `v-if` on the rect leaves a `<!---->` placeholder and fails
  it (a `v-for` over a zero-or-one-item list doesn't); say why in a comment. Keep the `v-for`. The comment is an HTML
  comment on its own line inside the `<svg>`, directly above the `<rect` whose `v-for` is over
  `selected == null ? [] : [selected]` (nothing else between the frame rect's `/>` and it), and it names `v-if` and
  the word `placeholder` (e.g. `<!-- a v-for over zero or one cell, not a v-if: a false v-if leaves an empty comment
  placeholder in the markup -->`). Don't write a literal `<!---->` in it: the first `-->` would end the comment. The
  comment is static, so it renders the same with and without `selected` and the markup tests still hold.
- **`src/roll/geometry.ts`**: replace the `selBox` stub (keep it next to `frameBox`).
- **`src/composables/useRoll.ts`**: header comment only (`stepBack` is now reached by ⌘Z / Ctrl+Z, feature 9; list
  this spec). No behaviour change.
- **`src/text.ts`**: no new words (the outline and the keys have no labels).
- **`docs/log.md`**: one line at the top.

Why a cell rather than a cube for the selection: see "stays on its cell" above. Why the pure module plus a
lifecycle-free composable: the repo has no DOM test environment, so the key meanings are tested as pure functions
and the wiring end to end on a real `createRoll` with a fake event target.

## Test plan

- `src/roll/keys.test.ts` (new): `moved` (all four arrows from all four cells, wrapping), `lineRoll` (the table and
  all eight rolls reached), `keyAction` (each key; hidden outline; ⌘Z/Ctrl+Z incl. repeat; Z alone, Shift+⌘Z, ⌥⌘Z;
  N; Enter incl. repeat and a focused button; ?; sheet open; unmapped keys; browser shortcuts with ⌘/Ctrl/⌥),
  `focusKind`, `attachKeys` on a fake target (actions and `preventDefault`, state read per key, keys left to the
  browser, buttons and fields, `pointerdown`, detach), purity.
- `src/composables/useKeys.test.ts` (new): end to end on `createRoll` over a fake `localStorage`: the outline hidden
  at first and read-only, first arrow shows only, moves and wraps, first Shift+arrow shows only, hides on
  pointerdown and comes back on its cell, other keys don't show it; Shift+arrows roll and the outline stays on its
  cell; ⌘Z/Ctrl+Z step back; not past the scramble or a new scramble; N with and without a hint; Enter solved and
  not; Enter on a button; ? toggles; nothing but ? acts with the sheet open; detach.
- `src/roll/geometry.test.ts` (added a describe): `selBox` position and size, on the board and clear of the
  neighbour's frame.
- `src/components/RollBoard.test.ts` (added a describe): no outline without `selected`; the white `rect.sel` for each
  cell; with the hint, after the frame and before the arrow, the rest unchanged; cubes unchanged. A second describe
  reads the source (`?raw`) and pins the comment right before the outline's rect, naming `v-if` and `placeholder`.
- `src/App.test.ts` (added a describe): no outline on load; the wiring (`createKeys` with `help`, attached in
  `onMounted`, detached, `:selected` bound); no Undo button. The last one passes already and guards the plan
  decision.

No earlier test was changed; the new tests are only added (one import line extended in `geometry.test.ts` and
`RollBoard.test.ts`).

## Acceptance criteria

- [ ] `npm test` passes, including the new and extended tests above, unedited.
- [ ] `npm run build` passes (vue-tsc and Vite).
- [ ] No file in Non-goals changed beyond what Design names.
- [ ] `docs/log.md` has one new line at the top.
- [ ] `RollBoard.vue` keeps the one-item `v-for` on `rect.sel`, with the comment above it saying why (not a `v-if`);
  the rendered board is otherwise unchanged.

By eye (`npm run dev`, http://localhost:5173, desktop browser with a keyboard; to start from the first scramble,
clear the `tadaroll` key in localStorage):

- [ ] On load no outline. → shows a white outline on the top-left cube without moving anything; → again moves it to
  the top right; → again wraps it back.
- [ ] Shift+→ rolls the outlined row with the same slide as a drag, and the outline stays on its cell; Shift+↓ rolls
  its column.
- [ ] ⌘Z (Mac) / Ctrl+Z steps back one roll at a time and stops at the scramble; the page doesn't scroll on arrows.
- [ ] Click or touch the board: the outline goes; the next arrow brings it back on the same cell.
- [ ] Hints on (?, switch): N makes the arrowed roll, repeatedly until solved; then Scramble shows and N does
  nothing; Enter deals a new board. Hints off: N does nothing.
- [ ] ? opens the sheet; arrows, ⌘Z, N and Enter do nothing to the board while it is open; ? closes it, and Esc does
  too. After closing, Enter with the ? focused reopens the sheet and doesn't also scramble.
- [ ] With Hints on, the outline on a framed cube sits just outside the blue frame, not on top of it.

## Open questions

- **Discoverability**: nothing on screen tells a desktop player the keys exist. Chosen: leave it out of this feature
  (the README asks for none); a line in the help sheet for fine-pointer devices could go in `docs/backlog.md`.
- **Plain Z as step back** (the 3×3 app had it): left out; the plan names ⌘Z / Ctrl+Z only.

## Changes

- 2026-12-09: The outline's one-item `v-for` in `RollBoard.vue` had no comment saying why it isn't a `v-if`; it now must have one right above the rect (pinned by a source test).
