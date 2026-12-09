# Scramble once solved

Status: done

Milestone 2 "Tadaroll", feature 6. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll". The reference is `prototypes/roll/index.html`: the button
(`.roundbtn`, `.roundbtn.go`, `.roundbtn.pill`, `ICONS.shuffle`, `icon()`), the row under the board (`shell`: `.under`
› `.row` › `.mid`, and the `.row`/`.mid` CSS), when it shows (`render`: `.off` unless `solved(g)`) and what a press
does (`act('scramble')` → `deal()`). It builds on features 1 (`scrambled`, `solved` in `src/roll/model.ts`), 3 (the
save) and 4 (the screen: `useRoll`, `App.vue`'s `.stage`/`.boardwrap`/`.under`); it changes none of `model.ts`,
`hints.ts`, `save.ts`, `RollBoard.vue`.

## Goal

When the board is solved, a small blue Scramble pill (a shuffle icon and the word) shows under the board; a press
deals a new full random scramble, saves it, and the button goes. At any other time it isn't there. It hangs in
`.under`, out of the flow, so the board never moves when it comes or goes.

## Non-goals

- **No analytics** (`scramble` event is feature 10). Don't touch `analytics.ts` or `main.ts`.
- **No keyboard** (Enter is feature 9). But `scramble()` guards itself (does nothing unless solved), so feature 9 can
  call it straight from Enter.
- **No hints** (feature 8). There is no hint state yet; see "Hook for feature 8" below.
- No Next button (feature 8 shares the `.mid` slot), no ? or sheet (feature 7), no step back, no "Solved" text,
  no celebration, no move counter.
- No change to `docs/spec.md` (feature 11), `package.json`, `wrangler.jsonc`, `model.ts`, `hints.ts`, `save.ts`,
  `RollBoard.vue`, `RollCube.vue`, `TopBar.vue`.

## Behavior

### When it shows

- The button is in the page exactly when `solved(game)` (every cube white side up, `model.solved`), whatever
  `game.won` says: a saved home board with no rolls (`won: false`, which `readSaved` accepts) shows it too.
- Otherwise it is not rendered at all (`v-if`, not hidden with opacity): nothing to tab to or for a screen reader
  to find while the board is unsolved. This differs from the prototype, which keeps it in the page at opacity 0.
- It comes and goes with a 0.2s opacity fade (the prototype's `.off` transition), through Vue's `<Transition
  name="fade">`: `.fade-enter-active, .fade-leave-active { transition: opacity .2s }`, `.fade-enter-from,
  .fade-leave-to { opacity: 0 }`, and `.fade-leave-active { pointer-events: none }` so a fading-out button can't be
  pressed twice. With `prefers-reduced-motion: reduce`, no transition (it just appears and goes).
- On load: the fixed first scramble is unsolved, so no button; a saved solved game shows it at once.

### A press

`useRoll().scramble()`:

- If the board isn't solved, does nothing (no new game, no save). The button can't be pressed then, but Enter
  (feature 9) will call this too.
- Otherwise: `slides` is set to a new empty array (nothing slides over the edge; the four cubes just glide to their
  new cells and repaint, with the board's existing transitions), `game` is set to `scrambled()` (the model's full
  random scramble, `Math.random`, never solved, `hist: []`, `won: false`; a new object), then
  `saveRoll({ game, hints })` once, with the Hints setting unchanged. Storage that throws leaves it working, unsaved.
- The board is now unsolved, so the button fades out. Rolls after it count from the new scramble (`hist` starts
  empty), and a reload carries on from it.

### The look (as the prototype's)

- A `<button type="button" class="roundbtn go pill">`, its content exactly: the shuffle icon, then
  `<span>Scramble</span>` (the word `SCRAMBLE` from `src/text.ts`). No `aria-label`: the word names it.
- The icon: an inline `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"
  stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` with the prototype's five
  `ICONS.shuffle` paths, in order: `M16 3.5h4.5V8`, `M3.5 20 20.5 3.5`, `M20.5 16v4.5H16`, `m14.5 14.5 6 6`,
  `M3.5 4 9 9.5`.
- Styles, global in `src/style.css` (a new "round buttons" block under "buttons"), so feature 8's Next reuses the
  base:
  - `.roundbtn { appearance: none; border: 0; width: 52px; height: 52px; padding: 0; border-radius: 50%; display:
    grid; place-items: center; color: var(--accent); background: var(--card); font-family: var(--sans); cursor:
    pointer; transition: opacity .2s, background-color .2s, color .2s; }` (the prototype's, plus the font and cursor
    its global `button { font: inherit; cursor: pointer }` gave it)
  - `.roundbtn:active { background: var(--fill-press); }`
  - `.roundbtn.go { background: var(--accent); color: #fff; }` (`--accent` is `#0a84ff`)
  - `.roundbtn.go:active { background: color-mix(in srgb, var(--accent) 80%, #000); }`, right after `.go`: pressed,
    the blue pill darkens (about `#0869cc`). Without it `.go` (same specificity, later) hides `.roundbtn:active`, so
    the pill never looked pressed. Derived from `--accent`, no new token (the theme is dark only); it eases in with
    the existing `background-color .2s`. Next (no `.go`) keeps `--fill-press`.
  - `.roundbtn.pill { position: relative; width: auto; height: 38px; align-self: center; border-radius: 19px;
    padding: 0 16px 0 13px; display: flex; align-items: center; gap: 7px; font-weight: 500; font-size: 15px;
    letter-spacing: .01em; }`
  - **Hit area**: `.roundbtn.pill::after { content: ''; position: absolute; inset: -3px 0; }` stretches the tap target
    to 44px tall (Apple's minimum) without changing the look; the pill is ~120px wide, so width needs nothing. The
    row is 72px tall, so the 3px over each edge stays inside it.
- The existing `button:focus-visible` outline applies.

### Where it sits

- `App.vue`'s `.under` now holds `<div class="row"><span class="mid">…</span></div>`; the button (inside its
  `<Transition>`) is the `.mid`'s child. The row and `.mid` are always rendered, even with no button, so feature 8
  can put Next in the same slot and its progress under the row.
- Scoped in `App.vue`, as the prototype's: `.row { min-height: 72px; display: grid; justify-content: center;
  align-items: center; padding-inline: 8px; }`, `.mid { display: grid; }`, `.mid > * { grid-area: 1 / 1;
  justify-self: center; }` (children overlaid and centred: Scramble and, later, Next take turns in one place).
  Leave out the prototype's `.row > :first-child/:last-child` justify rules: the row has one child.
- `.under` stays absolute at `top: 100%` (feature 4), so the button coming or going never moves the board; the
  button's centre sits 24px + 36px = 60px under the board's bottom edge.

### Hook for feature 8

The prototype's `deal()` plans the hint when Hints is on. Keep that in one place: `scramble()` in `useRoll.ts` is the
only code that deals a scramble, and feature 8 adds its "plan the hint if `hints`" line there, right after
`game.value = scrambled()`. Write it so the deal is one obvious step (a short comment saying feature 8 plans the hint
here is welcome; no hint code, no `hints.ts` import now).

## Design

### Changed and new files

```ts
// src/composables/useRoll.ts
export interface RollPlayer {
  game: Readonly<ShallowRef<Game>>
  hints: Readonly<Ref<boolean>>
  slides: Readonly<ShallowRef<readonly Slide[]>>
  roll: (id: MoveId) => void
  /** Deals a new full scramble once the board is solved; does nothing before. */
  scramble: () => void          // stubbed (empty body); build it
}
```

- `src/composables/useRoll.ts`: build `scramble()` (stub in place) with `scrambled` and `solved` from `../roll/model`.
  Update the file's top comment to mention the scramble and spec 06.
- `src/components/ScrambleButton.vue` (stub in place, replace the body): no props, no emits; the root is the
  `<button>`, so `@click` on `<ScrambleButton>` lands on it (attribute fallthrough). Imports only `SCRAMBLE`. No
  `<style>` of its own (the look is in `style.css`). A one-line comment at the top saying what it is.
- `src/App.vue`: import `ScrambleButton`, `computed`, `solved`; take `scramble` from `useRoll()`;
  `const done = computed(() => solved(game.value))`; in `.under`:
  ```vue
  <div class="under"><div class="row"><span class="mid">
    <Transition name="fade"><ScrambleButton v-if="done" @click="scramble" /></Transition>
  </span></div></div>
  ```
  The `.row`, `.mid`, `.mid > *` and fade rules (with the reduced-motion one) in its scoped style; update the top
  comment.
- `src/style.css`: the round button block above.
- `vitest.config.ts`: `test.css.include` lets `src/style.css` through, so `src/style.test.ts` reads it as text (other
  CSS stays emptied).
- `src/text.ts`: `SCRAMBLE = 'Scramble'` (added, so the tests compile).
- `docs/log.md`: one line at the top (date, what changed, PR link or "(PR to follow)").

Decisions:
- **`v-if` with a fade**, not the prototype's always-there `.off` (opacity 0, no pointer events): the same look, and no
  invisible button for the keyboard or a screen reader to land on.
- **`solved(game)`, not `game.won`**: the prototype's check; covers a solved board with no rolls.
- **The guard lives in `scramble()`**, not only in the template: one rule for the button and feature 9's Enter.
- **`slides` cleared on scramble**: the last roll's slide must not replay, and a scramble pushes nothing over an
  edge. (The board's watch skips an empty list, so this draws nothing.)
- **A component for the button** (`ScrambleButton.vue`) rather than inline markup in `App.vue`: it renders alone in a
  test, and the icon's markup stays out of the app shell.
- **Round button styles global** in `style.css`: feature 8's Next is a `.roundbtn` too.
- **44px hit area** with an invisible `::after`: the 38px pill is under Apple's 44pt; the look the user accepted stays.
- **Pressed blue pill darkens** (`color-mix` of `--accent` with 20% black) rather than dimming its opacity: opacity is
  the fade's, and a press that also faded would fight it.

## Test plan

Vitest, rendering to a string as the existing tests do (no DOM environment):

- `src/composables/useRoll.test.ts`, "scrambling (feature 6)": from a solved saved game, `scramble()` deals exactly
  `scrambled()` under a seeded `Math.random` (so it is the model's function), unsolved, `hist: []`, `won: false`,
  saved once with Hints kept; works from a saved home board (no rolls); does nothing while unsolved (same object, no
  write); clears `slides`; rolls after it count from it and a reload carries on; solving the dealt board by hand and
  pressing again deals another; throwing storage still scrambles.
- `src/components/ScrambleButton.test.ts`: a `type="button"` with classes `roundbtn go pill`; the 17px shuffle icon
  with the prototype's attributes and five paths, then `<span>Scramble</span>`; no `aria-label`.
- `src/App.test.ts`, "Scramble once solved (feature 6)": a solved saved game shows the button as `.under` › `.row` ›
  `.mid` › the pill, the only button on the page; a saved home board shows it; an unsolved board has no button and no
  "Scramble" but still the row and `.mid`; `App.vue` uses `ScrambleButton`, `solved(`, `@click="scramble"`, a
  `<Transition name="fade">` with the 0.2s opacity rules and none under reduced motion; the `.row`/`.mid` CSS. Each
  render now re-imports `App.vue` after `vi.resetModules()`, so the shared game loads that render's save.
- `src/text.ts`: `SCRAMBLE` is checked from the button test.

- `src/style.test.ts`: reads `style.css` as text (let through in `vitest.config.ts`; Vitest empties other CSS) and
  pins the `.roundbtn` rules in order, the `.go:active` rule exactly, and `:active`/`.go` unchanged. The rest of the
  round button styles are checked by a grep in the acceptance criteria.

The tests were checked against a throwaway build of this spec: all 169 tests pass, `npm run build` is clean. With the
stubs, 12 fail (the scramble does nothing; the button is empty; the app has no row or button) and the rest pass;
`vue-tsc -b` is clean.

## Acceptance criteria

- [ ] `npx vitest run src/composables/useRoll.test.ts src/components/ScrambleButton.test.ts src/App.test.ts src/style.test.ts` passes
  without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] No stub left in `useRoll.ts` or `ScrambleButton.vue`.
- [ ] `grep -E '^\.roundbtn' src/style.css` shows the six rules above (`.roundbtn`, `:active`, `.go`, `.go:active`,
  `.pill`, `.pill::after`) with the values given.
- [ ] `model.ts`, `hints.ts`, `save.ts`, `analytics.ts`, `main.ts`, `RollBoard.vue`, `package.json`,
  `wrangler.jsonc` are unchanged.
- [ ] `docs/log.md` has its line.

By eye, with `npm run dev` and http://localhost:5173 (dev tools' device mode, iPhone 12/13/14, 390×844), next to
`prototypes/roll/index.html` for the look. To get a solved board fast, paste in the console and reload:
`localStorage.setItem('tadaroll', JSON.stringify({v:1,game:{at:[0,1,2,3],rot:['WYBGOR','WYBGOR','WYBGOR','WYBGOR'],hist:[],won:false},hints:false}))`
(or solve the first scramble by hand; it is 12 rolls).

- [ ] On the unsolved first scramble: nothing under the board.
- [ ] Solved: the blue pill with the shuffle icon and "Scramble" fades in, centred, about 60px under the board; the
  board doesn't move (compare its position before and after, e.g. with the element picker's box).
- [ ] Rolling the solved board off solved: the button fades out; rolling back: it fades in.
- [ ] Holding the pill down (mouse or touch): it turns a darker blue; let go and it scrambles. Next (Hints on, the
  board unsolved) still goes grey (`--fill-press`) while held.
- [ ] A press: the cubes glide to a new, unsolved board, the button fades out, nothing slides over the edges. A
  reload shows the same new board, no button.
- [ ] The tap target is 44px tall (dev tools: hover the `::after`), the pill itself 38px; tapping just above or below
  the pill still scrambles.
- [ ] Keyboard Tab reaches it only when shown; it gets the blue focus ring.
- [ ] With "reduce motion" on (dev tools › Rendering › prefers-reduced-motion): it appears and goes without a fade.

## Changes

- 2026-12-09: The blue Scramble pill showed no pressed shade (`.roundbtn.go` hid `.roundbtn:active`); it now darkens
  while held, through `.roundbtn.go:active`.
