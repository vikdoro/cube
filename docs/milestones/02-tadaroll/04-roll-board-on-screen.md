# Roll board on screen

Status: done

Milestone 2 "Tadaroll", feature 4. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll". The reference for the look and feel is `prototypes/roll/index.html`: the
bevel cube (`cubeHTML`, `paintCube`, the `.look-bevel .box` CSS), the colours in `:root`, the board geometry
(`makeRoll`: cells, `pitch`, `w`; `.board` 96% wide), the drag (`board.onpointerdown/move/up`), the slide over the
edge (`leaving` and the ghost in `paint`), and the shell (`.nav`, `.app.wide`, `.stage`, `.boardwrap`, `.under`). It
builds on `src/roll/model.ts` (feature 1) and `src/roll/save.ts` (feature 3), and changes neither, nor `hints.ts`.

## Goal

The app shows the Roll board instead of the 3×3: the title "Tadaroll" in the top bar and the page title, the four
bevel cubes centred vertically at 96% of the width, and a drag on a row or column rolls it, one place per cube's width,
back if the finger comes back, with the cube that leaves one edge sliding in from the other. The game is loaded from
the save when the app starts and saved after each roll, so a reload carries on.

## Non-goals

- **Removing the 3×3** (feature 5): its components, composables, drills, `flatcube`, the opening and their tests stay
  in the repo, unused by `App.vue`, and must still build and pass. Don't delete or edit them, except `TopBar.vue`
  and its test, which become Tadaroll's (below).
- **The opening is not mounted.** It unfolds the 3×3 into the 3×3 board and types "Tadacube"; over the Roll board it
  would be wrong, and the plan drops it. `CubeOpening.vue` and `useOpening` stay unused until feature 5 deletes
  them. The board shows at once.
- No Scramble button (feature 6), no ? or help sheet (feature 7: the top right stays empty), no hints on the board
  (feature 8), no keyboard at all (feature 9: the 3×3's `attachKeyboard` is no longer attached), no analytics events
  (feature 10; `startAnalytics` in `main.ts` stays as is; the visit's turn count now stays 0 until then).
- No step back (⌘Z is feature 9); no Undo button ever.
- No change to `docs/spec.md` (feature 11), `package.json`, `wrangler.jsonc`, `model.ts`, `hints.ts`, `save.ts`.
- No dimming, no outline, no move counter.

## Behavior

### The screen

- Top bar: the title "Tadaroll" (`TITLE` from `src/text.ts`), top left, 26px bold, letter-spacing -0.02em, as in the
  prototype's `.nav h1`. Nothing else in the bar: no logo button, no Practice, no Scramble. The title is plain text,
  not a button.
- The page title (`index.html` `<title>`) is "Tadaroll".
- Under the bar, the board: a square 96% of the column's width (the column is the app's width, at most 480px, less
  8px padding each side: the prototype's `.app.wide`), with the four cubes. It is centred vertically in the space
  under the bar, the prototype's way: `.stage` is a flex column with `justify-content: center` and
  `padding-bottom: 56px`, so the board's centre sits 28px above the middle of that space, leaving room for what will
  hang under it. The board is never taller than that space (short landscape screens): its width is capped at the
  stage's height.
- `.boardwrap` (position relative) holds the board and an empty `.under` (position absolute, `top: 100%`, left and
  right 0, `padding-top: 24px`). Features 6 and 8 put Scramble, Next and the hint's progress in `.under`; being out of
  the flow, they never move the board.
- The title's left edge lines up 16px from the column's edge (the bar keeps 8px padding inside the app's 8px), as in
  the prototype's `.wide .nav`: on a phone, where the column fills the screen, that is 16px from the screen edge; on a
  screen wider than 480px the column is centred and the title follows it.
- Dark only; the cube colours are new tokens in `src/style.css` `:root`, copied from the prototype:
  `--red: #ea3a30; --orange: #ff8f1f; --yellow: #ffd60a; --green: #2fb357; --blue: #1f6fe5; --white: #f4f4f6`.
  The existing tokens (`--bg`, `--card`, `--accent`, `--sans`, …) already match the prototype's.
- Nothing on the page scrolls (as now: `html, body { overflow: hidden }`); at 390px wide nothing scrolls sideways.

### A cube

- Each cube is one element (`RollCube`), a bevel box as in the prototype's `.look-bevel .box`: background `#111113`,
  `border-radius: 9%`, and five sides as `<i>` children in the order top `u`, far `f`, near `n`, left `l`, right `r`,
  each filling the box (`inset: 0`) and cut to shape with the prototype's `clip-path` polygons; the top is
  `inset: 27%` with `border-radius: 1.4cqw`; the four sides have `filter: brightness(.86)`. Each side's colour is set
  inline as `background-color: var(--white)` etc. from `sideColours(way)`; the side colours change with a
  `background-color .17s` transition.
- `cqw` needs a container: the board is `container-type: inline-size`, as in the prototype.

### The board

- A `div.board` with `role="group"` and `aria-label` `BOARD_LABEL` ("Four cubes. Drag a row or column to roll it.",
  from `src/text.ts`), `position: relative`, `aspect-ratio: 1`, `overflow: hidden` (the slide's copies are cut off at
  the edge), `touch-action: none`, `user-select: none` (and `-webkit-user-select`), `margin: 0 auto`.
- Four cubes, one per piece, keyed by the piece's number (so a roll moves the same element, which glides), each with
  `data-p="<piece>"` and class `pc`: `position: absolute`, `transform: translate(-50%, -50%)`, inline
  `left`/`top` = `centre(at[p])` in %, `width`/`height` = `CUBE_WIDTH`% (47.3%); `cursor: grab`. They glide to a new
  cell with `transition: left .17s ease-out, top .17s ease-out`; with `prefers-reduced-motion: reduce`, no transition.
- Cells: 0 top left, 1 top right, 2 bottom left, 3 bottom right; centres at 25.5% and 74.5% (`1 + (k + .5) × 49`).

### The drag

As the prototype's, through the pure `src/roll/drag.ts`:

- `pointerdown` on a cube starts a drag on that piece at the pointer's position (`startDrag`), measures the board's
  width in px once (`getBoundingClientRect().width`), and captures the pointer on the cube
  (`setPointerCapture`, in a `try`: it throws on some synthetic events). A press between cubes does nothing. While a
  drag is on, another pointer's down is ignored; only the dragging pointer's moves and up count (`pointerId`).
- `pointermove`: `dragTo(drag, board, x, y, width)` gives the new drag and the rolls to make; each is emitted in order
  as `roll` and the parent rolls the game.
  - The line is picked once the finger is `DEAD_ZONE` (10px) or more from the start: more across than down
    (`|dx| > |dy|`) takes the row of the cell the cube is on now, otherwise (also on a tie) its column. Once picked,
    the line stays for the drag, whatever the finger does.
  - The rolls made so far follow `Math.round(along / step)`, where `along` is `dx` for a row and `dy` for a column and
    `step` is a cube's pitch in px (`width × 49 / 100`): one roll each time the finger has gone a cube further, to the
    nearest place, back (the opposite roll) when it comes back, on the other way past the start. Several at once if
    the finger jumped. `+` is right for a row, down for a column. A width of 0 or less makes no rolls.
  - `dragTo` doesn't change the drag it's given; it returns the same start and piece.
- `pointerup` and `pointercancel` (of the dragging pointer) end the drag. `lostpointercapture` ends it too.
- A roll back by drag is a roll like any other: `roll(game, inverse)` adds it to `hist` (as the prototype does).

### The slide over the edge

When a roll pushes a cube off one edge, it comes back on the other: a copy of the cube, the way up it was before the
roll, slides out over the edge it left while the cube itself, rolled, slides in from beyond the opposite edge (as the
prototype's `paint` does with `leaving`):

- `slides(before, id)` gives, for each cube the roll takes over the edge (one per roll on 2×2), its piece, its way up
  before the roll, the copy's `from` (the cell it was on) and `to` (one pitch further, out of the board), and where
  the cube enters from (`enter`: its new cell less one pitch the way it moved).
- The board draws it from its `slides` prop each time that prop changes (a new array per roll): for each slide, the
  cube's element is put at `enter` with no transition, the browser is made to lay it out (read `offsetWidth`), and the
  transition is put back so it glides to its cell; a copy (`RollCube` with the slide's `way`, class `pc ghost`, no
  `data-p`, `aria-hidden="true"`, no pointer events) is drawn at `from` and glides to `to`, then is removed after 220ms.
- Several rolls in one pointer move: `slides` holds only the last roll's; the earlier ones' cubes just glide across.
  It needs a jump of more than a cube's width in one move event, and is not worth more.
- With reduced motion, no copy and no slide: the cube just appears in its cell.
- Nothing slides on load (the `slides` prop is empty at first, and a render with slides already set draws none).

### The game state

`useRoll()` is the one shared game (a composable like `useOpening`: a `createRoll()` factory for tests, `useRoll()`
returning one shared instance created on first call, not at import):

- On creation it calls `loadRoll()` once: the saved game and Hints setting, or a fresh game (the fixed first scramble,
  hints off) when there is none or it won't do.
- `roll(id)`: notes `slides(game, id)` (before the roll), sets `game` to `model.roll(game, id)` (a new object; the old
  one is not changed), then `saveRoll({ game, hints })` once, with the Hints setting as loaded (feature 7 changes it).
  Storage that throws leaves the game working, just unsaved (`saveRoll` already swallows it).
- `game`, `hints` and `slides` are handed out read-only.

## Design

### New files

```ts
// src/roll/geometry.ts — pure, no vue/DOM/storage
export interface Point { x: number; y: number }
export interface Slide { piece: number; way: string; from: Point; to: Point; enter: Point }
export type Side = 'u' | 'f' | 'n' | 'l' | 'r'
export const PITCH = 49                 // % of the board per cell (98 / 2)
export const CUBE_WIDTH = 47.3          // % (PITCH - 1.7)
export const SIDES: readonly Side[]     // ['u', 'f', 'n', 'l', 'r']: way-up indices 0, 2, 3, 4, 5
export const COLOUR_NAME: Readonly<Record<Colour, string>>   // W white, Y yellow, B blue, G green, O orange, R red
export function centre(cell: number): Point
export function sideColours(way: string): Record<Side, string>   // 'var(--white)' …
export function slides(before: Board, id: MoveId): Slide[]          // uses MOVES[id].wrap and .to

// src/roll/drag.ts — pure
export type Line = 'r0' | 'r1' | 'c0' | 'c1'
export interface Drag { piece: number; x: number; y: number; line: Line | null; done: number }
export const DEAD_ZONE = 10
export function startDrag(piece: number, x: number, y: number): Drag
export function dragTo(d: Drag, b: Board, x: number, y: number, width: number): { drag: Drag; rolls: MoveId[] }

// src/composables/useRoll.ts
export interface RollPlayer {
  game: Readonly<ShallowRef<Game>>
  hints: Readonly<Ref<boolean>>
  slides: Readonly<ShallowRef<readonly Slide[]>>
  roll: (id: MoveId) => void
}
export function createRoll(): RollPlayer
export function useRoll(): RollPlayer
```

- `src/components/RollCube.vue`: props `{ way: string }`; root `div.box` with the five `<i>`; the bevel CSS (scoped).
  Feature 7's goal cube reuses it.
- `src/components/RollBoard.vue`: props `{ board: Board; slides?: readonly Slide[] }`, emits `roll: [id: MoveId]`;
  imports `startDrag` and `dragTo` from `../roll/drag` and calls `emit('roll', id)` for each roll; the board and
  `.pc` CSS; the slide (a `watch` on `props.slides`, `flush: 'post'`, with template refs to the cube elements and a
  small list of copies).

Stubs of all five are already in place so the tests load; replace their bodies, keep names and types.

### Changed files

- `src/App.vue`: replace the 3×3 screen. Only `TopBar`, `RollBoard` and `useRoll`:
  ```vue
  <div class="app">
    <TopBar />
    <main class="stage"><div class="boardwrap">
      <RollBoard :board="game" :slides="slides" @roll="roll" />
      <div class="under"></div>
    </div></main>
  </div>
  ```
  Styles (scoped): `.app { height: 100%; max-width: 480px; margin: 0 auto; display: flex; flex-direction: column;
  padding-inline: 8px; padding-block-end: calc(16px + env(safe-area-inset-bottom, 0px)); touch-action: none; }`,
  `.stage { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center;
  padding-bottom: 56px; container-type: size; }`, `.boardwrap { position: relative; }`,
  `.under { position: absolute; left: 0; right: 0; top: 100%; padding-top: 24px; }`, and the board's width capped at
  the stage's height (e.g. `.boardwrap :deep(.board) { width: min(96%, 100cqh); }`, or the board's own `width: 96%`
  plus `max-width: 100cqh`). No import of `flatcube`, the opening, the sheets, `usePlayer`, `useSheets`, `board.ts`
  or `attachKeyboard`; the comment at the top says what the screen is now.
- `src/components/TopBar.vue`: `<header class="nav"><h1>{{ TITLE }}</h1></header>`; `.nav { display: flex;
  align-items: center; gap: 8px; padding: 8px 8px 4px; min-height: 56px; }`, `h1 { flex: 1; margin: 0;
  font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }`. No imports but `TITLE`. Feature 7 adds the ?.
- `src/components/TopBar.test.ts`: rewritten (done) for the new bar; its opening tests go, as the bar no longer has
  the opening. The opening's own tests (`opening.test.ts`, `useOpening.test.ts`) stay until feature 5.
- `src/text.ts`: `TITLE` and `BOARD_LABEL` (added, with their values, so the tests compile).
- `src/style.css`: the six cube colour tokens in `:root`; the header comment stays true.
- `index.html`: `<title>Tadaroll</title>`.
- `docs/log.md`: one line at the top (date, what changed, PR link).

Decisions:
- **Pure drag and geometry modules**: the repo has no DOM test environment (component tests render to a string), so
  everything that can be wrong in the drag or the slide is a pure function with its own tests; the components only
  wire pointer events and draw.
- **`RollBoard` takes the board as a prop and emits rolls** instead of calling `useRoll` itself: it can be rendered
  in a test with any board, and features 8 and 9 add the arrow, frame and selection as props.
- **The slide lives in `useRoll`'s `slides`**, not only in the board's drag, so Next (feature 8) and the keyboard
  (feature 9), which roll through `useRoll`, get the same slide.
- **The opening is not mounted** (see Non-goals).
- **`TopBar.vue` is rewritten in place** rather than a new component beside it: it is the app's top bar, and feature 7
  adds the ? to it.

## Test plan

All with Vitest, rendering components to a string as `TopBar.test.ts` did (no DOM environment):

- `src/roll/geometry.test.ts`: cell centres and cube width; the side colours in order and after a roll; the colour
  names; the slide on `r0+`, `r0-` and `c1+` from home, and for all eight rolls on the first scramble (piece found by
  cell, way before the roll, `to` and `enter` one pitch out); the module is pure.
- `src/roll/drag.test.ts`: the start; the 10px dead zone; row or column by the bigger move, tie to the column, by the
  cell the cube is on now; the line kept when the finger turns; one roll per cube's width rounded to the nearest, back
  when it comes back and on past the start, several at once, column down and up, scaled by the board's width, none at
  width 0; the given drag not changed; the module is pure.
- `src/composables/useRoll.test.ts` (with a stubbed `localStorage`): a fresh game with nothing saved and no writes;
  the saved game and Hints loaded; storage read once; read-only state; a roll as the model's, saved once with Hints
  kept; a save per roll, a new `createRoll` carries on; `slides` noted before each roll; throwing storage still rolls;
  `useRoll` is one shared instance; nothing loaded at import.
- `src/components/RollBoard.test.ts`: one cube's markup and colours, and its bevel CSS; the board's role and label;
  four cubes keyed `data-p` 0–3 at their cells' centres, 47.3% wide, with their colours; cubes follow `at`; no copy
  drawn on a render with slides set; the board's source uses `startDrag`/`dragTo`, `setPointerCapture`,
  `touch-action: none` and `emit('roll'`.
- `src/components/TopBar.test.ts` (rewritten): the title from `TITLE`, 26px bold; no buttons, no 3×3 or opening.
- `src/App.test.ts`: "Tadaroll" in the bar and `index.html`'s title (no "Tadacube" left there); the board from a saved
  game inside `.stage` › `.boardwrap`, then `.under`; no Practice, Scramble, opening or SVG on the page and no 3×3
  import in `App.vue`; the `.stage`/`.boardwrap`/`.under` centring rules.

The tests were checked against a throwaway build of this spec (all 286 tests in the repo pass and `vue-tsc -b` is
clean). With the stubs, 45 fail ("… not built yet" or the stub markup) and the rest pass, `vue-tsc -b` clean.

Not tested by the suite (CSS is not loaded in tests): the colour tokens in `style.css` (checked in the acceptance
criteria), and everything by eye below.

## Acceptance criteria

- [ ] `npx vitest run src/roll/geometry.test.ts src/roll/drag.test.ts src/composables/useRoll.test.ts src/components/RollBoard.test.ts src/components/TopBar.test.ts src/App.test.ts`
  passes without editing the tests.
- [ ] `npm test` and `npm run build` pass (the 3×3's code and tests still build and pass, unused).
- [ ] No stub left in the five new files.
- [ ] `grep -E -- '--(red|orange|yellow|green|blue|white):' src/style.css` shows the six prototype colours.
- [ ] `model.ts`, `hints.ts`, `save.ts`, `package.json`, `wrangler.jsonc` and the 3×3 files are unchanged (apart from
  `TopBar.vue`/`TopBar.test.ts`).
- [ ] `docs/log.md` has its line.

By eye, with `npm run dev` and http://localhost:5173 (dev tools' device mode, iPhone 12/13/14, 390×844, and a short
landscape window, e.g. 844×390):

- [ ] At 390px: no sideways scroll; the title 16px from the left edge, 26px bold; the board 96% of the column wide,
  sitting a little above the middle of the space under the title; the cubes look like the prototype's
  (open `prototypes/roll/index.html` side by side).
- [ ] Short landscape: the whole board fits, nothing scrolls.
- [ ] A slow drag right on the top row rolls it one place per cube's width; back to the start undoes it; on past the
  start rolls the other way. Same for a column, up and down. The page doesn't scroll or select text.
- [ ] The cube leaving the right edge slides out while its rolled self slides in from the left (and the same on every
  edge), with no flash of the cube crossing the board.
- [ ] A drag starting between cubes does nothing; a second finger during a drag does nothing.
- [ ] Reload after a few rolls: the same board. In a private window: the game plays, starting on the first scramble.
- [ ] With "reduce motion" on (dev tools › Rendering › prefers-reduced-motion): cubes jump, no slide.
