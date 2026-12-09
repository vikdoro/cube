# Help sheet

Status: done

Milestone 2 "Tadaroll", feature 7. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll" (point 4). The reference is `prototypes/roll/index.html`: the ? (`MID_Q`,
`STROKE_Q`, `Q_PATH`, `corner()`, the `.iconbtn` and `.nav .iconbtn` CSS), the sheet (`sheetHTML()`, `openNotes()`,
`.bsheet`, `.goal`, `.switchrow`, `.switch`), what the switch does (`act('hints')`) and the pull down (`pull`, the
pointer listeners near the end of part 2). It builds on features 3 (the saved Hints setting), 4 (`useRoll`, `App.vue`,
`TopBar.vue`, `RollCube.vue`) and the 3×3's `BottomSheet.vue`, kept for this.

## Goal

A thin blue ? at the top right opens a bottom sheet: "How to play", the goal cube, one line on how to play, and the
Hints switch. The switch shows the saved Hints setting and changes it; turning Hints on saves it and closes the sheet
a moment later, so the board shows. The ✕, a pull down by the sheet's top, a tap outside and Esc close it.

## Non-goals

- **No hints on the board** (feature 8): nothing on the board changes when Hints is on. This feature only stores and
  toggles the setting; see "Hooks" below.
- **No keyboard shortcut** to open it (`?` is feature 9). Esc closing it is the `<dialog>`'s own behaviour, already
  in `BottomSheet.vue`; it is kept (see Decisions).
- **No analytics** (`hints` event is feature 10). Don't touch `analytics.ts` or `main.ts`.
- No other content in the sheet (no scramble depth, size, start over, credits, links).
- No change to `model.ts`, `hints.ts`, `save.ts`, `geometry.ts`, `drag.ts`, `RollBoard.vue`, `RollCube.vue`,
  `ScrambleButton.vue`, `style.css`, `docs/spec.md` (feature 11), `package.json`, `wrangler.jsonc`.

## Behavior

### The ?

- In the top bar, after the title: `<button type="button" class="iconbtn" aria-label="How to play and hints"
  aria-haspopup="dialog">` holding only the icon. The label is `HELP_LABEL` from `src/text.ts`.
- The icon is the prototype's `MID_Q(24)`, inline: `<svg viewBox="0 0 16 16" width="24" height="24" fill="none"
  stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` with
  one `<path d="M4.9 5.2C5.1 3.6 6.3 2.6 7.9 2.6c1.8 0 3 1.1 3 2.6 0 1.1-.6 1.8-1.5 2.4-1 .6-1.45 1.2-1.45 2.3v.3">`
  and the dot `<circle cx="7.95" cy="13.08" r="1.03" fill="currentColor" stroke="none">`.
- Look (scoped in `TopBar.vue`, the prototype's): `.iconbtn { appearance: none; border: 0; width: 44px; height: 44px;
  padding: 0; border-radius: 50%; display: grid; place-items: center; color: var(--accent); background: none;
  cursor: pointer; }`, `.iconbtn:active { background: var(--fill); }`, and `.nav .iconbtn { margin-right: -16.5px; }`
  so the glyph's right edge sits 16px from the screen's edge, as the title's left edge does (the app pads 8px, the bar
  8px; the 44px button's empty right part goes past the edge, hidden by `overflow: hidden` on the page). The glyph's
  right edge is its ink, stroke included: the path's rightmost point is x 10.9 (at the end of the first curve, where
  the line runs straight down), plus half the 1.55 stroke, so 11.675 of the 16-unit viewBox, 17.51px into the 24px
  icon, 27.51px into the button (the icon is centred, 10px in), 16.49px short of the button's right edge. With -16px
  that left the ink 16.49px from the screen edge (and the bare path, without its stroke, 17.65px: the "17.6px" a
  review measured); -16.5px puts the ink at 15.99px. The global `button:focus-visible` ring
  applies. The title's look is unchanged.
- A press opens the sheet. `TopBar` only emits `help`; the app owns whether the sheet is open (so feature 9's `?`
  key can open it the same way).

### The sheet

Built on `BottomSheet.vue` (title `HELP_TITLE`, "How to play"; the grab, the title and the ✕ come from it). Its
content, in order:

1. **The goal row**: `<div class="goal">`, the goal cube then `<p>` with `HELP_TEXT` ("Drag a row or column to roll
   it. Get every cube like this one."). The cube is `RollCube` with `way` = `SOLVED`, class `goalcube`,
   `aria-hidden="true"` (the line says what it is). Scoped CSS: `.goal { display: flex; gap: 12px; align-items:
   center; }`, `.goalcube { width: 52px; height: 52px; flex: none; }`. The `<p>` gets the muted colour from the
   global `.sheet p` rule.
2. **The Hints switch**: `<button type="button" class="switchrow" role="switch" :aria-checked="hints">` holding
   `<span><b>Hints</b><small>Shows each roll, one routine at a time</small></span><i class="switch"
   aria-hidden="true"></i>`. The words are `HINTS` and `HINTS_NOTE`. The button is named by the `<b>`
   (`aria-labelledby`) and described by the `<small>` (`aria-describedby`), with ids from `useId()`.
   `aria-checked` renders `"true"` or `"false"`.
   Scoped CSS, the prototype's plus what its global `button` rule gave it:
   - `.switchrow { appearance: none; border: 0; width: 100%; display: flex; align-items: center; gap: 12px; padding:
     12px 14px; border-radius: 14px; background: var(--bg); color: inherit; font: inherit; text-align: left; cursor:
     pointer; }`
   - `.switchrow span { flex: 1; display: grid; }`, `.switchrow small { color: var(--muted); font-size: 13px; }`
   - `.switch { width: 51px; height: 31px; border-radius: 16px; background: var(--fill-press); position: relative;
     transition: background-color .2s; flex: none; }`
   - `.switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px;
     border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,.3); transition: transform .2s; }`
   - `[aria-checked="true"] .switch { background: var(--green); }`, `[aria-checked="true"] .switch::after {
     transform: translateX(20px); }`
   - `@media (prefers-reduced-motion: reduce) { .switch, .switch::after { transition: none; } }`

No literal player-facing words in the sheet's template; all come from `src/text.ts`.

### The switch

A tap emits `hints` with the new setting (`!hints`); the app calls `useRoll().setHints(on)`:

- **On**: the switch turns green at once (the setting is saved), and 260 ms later the sheet emits `close` (the
  prototype's `setTimeout(…, 260)`: long enough to see the switch move, then the sheet steps aside so the board
  shows).
- **Off**: saved; the sheet stays open.
- Turning it on then off again within 260 ms cancels the pending close (`clearTimeout`); so does closing the sheet any
  other way. Each tap clears a pending timer before acting.

`setHints(on)` in `useRoll`: if `hints` already equals `on`, does nothing (no write). Otherwise sets it and calls
`saveRoll({ game, hints })` once. The game and `slides` are untouched. Storage that throws leaves it working,
unsaved. It is the only place `hints.value` is assigned. A reload shows the saved setting on the switch; later rolls
and scrambles keep it (they already save `hints`).

### Closing

All through `BottomSheet`, which emits `close`; the app sets its `help` ref to `false`:

- **✕**: as now, its `aria-label` now `CLOSE` ("Close") from `src/text.ts`.
- **Tap outside**: a click whose target is the `<dialog>` itself (the backdrop), and only when the press also started
  there. The dialog records it on every `pointerdown` (`@pointerdown="onPress"` on the `<dialog>`; `function
  onPress(e: PointerEvent) { pressedOutside = e.target === dialog.value }`, a plain `let pressedOutside = false`), and
  `onClick` closes only `if (pressedOutside && e.target === dialog.value)`. Why: with a mouse, a press on the grab or
  the title released off the sheet (a pull up, or sideways, over the dimmed board) makes the browser send the click to
  the nearest common ancestor of the two, the `<dialog>`, which looked like a tap outside. A pull down past 80px
  still closes through the pull. A press that starts on the backdrop and ends on the sheet still closes (it is a tap
  outside that slid); that's fine.
- **Esc**: as now (the modal dialog closes itself; its `close` event is reported).
- **Pull down** (new in `BottomSheet`): a `pointerdown` on `.grab` or `.head` starts a pull (one pointer at a time;
  a second is ignored). While it lasts, `pointermove`/`pointerup`/`pointercancel` listeners on `window` (added on
  start, removed on end) follow that pointer: the sheet is moved down by `max(0, clientY − startY)` px with an inline
  `transform: translateY(…)`, and gets class `pulling` (no transition, so it follows the finger). On `pointerup`
  more than 80px down: emit `close`. On any end the offset goes back to 0 (with `.sheet { transition: transform .2s
  ease-out }`, it springs back when short). `pointercancel` never closes. CSS: `.grab, .head { touch-action: none;
  user-select: none; -webkit-user-select: none; }`, `.sheet.pulling { transition: none; }`. The pull never moves the
  sheet up, and a pull up does nothing at all: the sheet stays put and stays open, with a mouse or a finger. Tapping
  the ✕ still closes it (a tap is a pull of 0).
- Focus: `showModal()` moves focus into the sheet (the ✕, the first focusable thing) and the browser returns it to
  the ? on close. Nothing to add.

## Design

### Changed and new files

```ts
// src/composables/useRoll.ts
export interface RollPlayer {
  // …as now, plus:
  /** Turns Hints on or off and saves it; does nothing if it already is. */
  setHints: (on: boolean) => void      // stubbed (empty body); build it
}
```

- `src/composables/useRoll.ts`: build `setHints` (stub in place, named `_on` in the stub; name it `on`, so the
  signature reads `function setHints(on: boolean)`). Update the top comment (mention Hints and spec 07).
- `src/components/TopBar.vue`: the ? button after the `<h1>`; `const emit = defineEmits<{ help: [] }>()`,
  `@click="emit('help')"`; imports `HELP_LABEL`; the three CSS rules above. Update the comment.
- `src/components/HelpSheet.vue` (stub in place, replace the body): `defineProps<{ open: boolean; hints: boolean
  }>()`, `defineEmits<{ close: []; hints: [on: boolean] }>()`. Renders `<BottomSheet :open="open"
  :title="HELP_TITLE" @close="close">` with the goal row and the switch. Holds the 260 ms timer (`setTimeout` /
  `clearTimeout`), cleared in its `close` handler and on each tap; clear it on unmount too (`onBeforeUnmount`). A
  one-line comment at the top saying what it is and the spec.
- `src/components/BottomSheet.vue`: the pull down above; the ✕'s label from `CLOSE`; the tap-outside guard
  (`pressedOutside`, `onPress`, the `onClick` check) with a one-line comment saying why. Keep everything else (the
  `<dialog>`, `showModal`, `onClose`, `onClick`, the markup order). Update its top comment to list the pull.
- `src/App.vue`: `import HelpSheet from './components/HelpSheet.vue'`; `ref` from vue; take `hints` and `setHints` from
  `useRoll()`; `const help = ref(false)`; `<TopBar @help="help = true" />`; and after `</main>`, still inside `.app`:
  `<HelpSheet :open="help" :hints="hints" @close="help = false" @hints="setHints" />`. (Bindings exactly as written;
  the tests read them.) Update the top comment.
- `src/text.ts`: `HELP_LABEL`, `HELP_TITLE`, `HELP_TEXT`, `HINTS`, `HINTS_NOTE`, `CLOSE` (added, so the tests compile).
- `docs/log.md`: one line at the top (date, what changed, "(PR to follow)").

### Hooks

- **Feature 8** (hints on the board): `setHints` is the one place Hints changes. Feature 8 plans the hint there when
  turned on with the board unsolved and drops it when turned off (the prototype's `g.hint = state.hints && !solved(g)
  ? planRoll(…) : null`). Leave a one-line comment at that spot; no hint code, no `hints.ts` import now. The 260 ms
  close is there so the first hinted roll shows at once.
- **Feature 9** (keyboard): `?` sets the app's `help` ref to `true`; Esc already closes (the dialog). Feature 9 adds
  "no other key acts while the sheet is open", reading the same `help` ref.
- **Feature 10** (analytics): the `hints` event goes in `setHints`, after the no-change guard.

### Decisions

- **The sheet's open state lives in `App.vue`** (`help` ref), not in `useRoll`: it is screen state, not game state,
  and isn't saved. `TopBar` and `HelpSheet` only emit.
- **`HelpSheet` takes `hints` as a prop and emits the new value** rather than calling `useRoll` itself: it renders
  alone in a test, and the app stays the one place that wires the game.
- **Esc kept** from `BottomSheet` (the native modal `<dialog>` does it; turning it off would need extra code against
  the platform). Feature 9 only adds `?`.
- **The pull down goes in `BottomSheet`**, the one sheet, rather than in `HelpSheet`: it is how a bottom sheet
  closes. Window listeners (as the prototype's document listeners) rather than pointer capture, because capture on
  `.head` would retarget the ✕'s click.
- **A no-change guard in `setHints`**: no needless write, and feature 10's event is sent only on a real change.
- **The goal cube is `RollCube`**, sized by the sheet. Its top's corner radius is `1.4cqw` with no container round
  it, so it resolves against the viewport, as the prototype's goal cube does; leave it.
- The prototype rebuilt the sheet on each open; here it is always in the page (closed `<dialog>`), so the switch
  reflects the setting reactively.

## Test plan

Vitest, rendering to a string as the existing tests do (no DOM environment; clicks, timers and pointers can't run, so
the wiring is read from the `?raw` source):

- `src/composables/useRoll.test.ts`, "the Hints setting (feature 7)": on saves once with the game and slides untouched
  (`readSaved` of the write gives the game and `hints: true`); off saves; no-op and no write when unchanged; survives
  a reload, and rolls and scrambles after keep it; storage that throws still sets it; `function setHints(on:
  boolean)` and only one `hints.value = ` in the source.
- `src/components/TopBar.test.ts`: one button, after the `</h1>`, `type="button"`, class `iconbtn`, the label from
  `HELP_LABEL`, `aria-haspopup="dialog"`; the 24px icon with the prototype's attributes, path and dot; emits `help`
  on click; the `.iconbtn` and `:active` CSS. (Replaces "has nothing else in it yet".) The ?'s alignment is worked out
  in the test from the path (its rightmost point, walked from the `d`), the stroke, the icon and button sizes, the
  `.nav .iconbtn` margin and the paddings (`.app` in `App.vue`, `.nav`): its ink must end within 0.25px of 16px from
  the screen edge (finding of 2026-12-09; it replaces the old `margin-right: -16px` check).
- `src/components/HelpSheet.test.ts` (new): a `<dialog class="sheet">` titled "How to play" with the ✕ named from
  `CLOSE`; the goal row (a solved bevel cube, `aria-hidden`, then the line); the switch (button, `switchrow`,
  `role="switch"`, the word and the note, `.switch`), named by the `<b>` and described by the `<small>`;
  `aria-checked` follows the `hints` prop; no literal words in its template; the emits, `emit('hints', …)`,
  `setTimeout`, `260`, `clearTimeout`; the switch and goal CSS.
- `src/components/BottomSheet.test.ts` (new): the `<dialog>` named by its title, the grab, head, ✕ and slot in order,
  not open; the ✕'s label from `CLOSE`; still `showModal`, `@close="onClose"`, the backdrop check and the ✕'s
  `emit('close')`; the pull down: `@pointerdown` on `.grab` and `.head`, `> 80`, `translateY(`, `pointerup`,
  `pointercancel`, `removeEventListener`, the `touch-action`, `transition` and `.pulling` CSS; a tap outside closes
  only when the press started outside (`@pointerdown="onPress"` on the `<dialog>`, `pressedOutside`, the `onClick`
  check) and the pull is clamped at 0 (finding of 2026-12-09).
- `src/App.test.ts`, "the help sheet (feature 7)": the ? after the title; the `<dialog>` after `</main>`, not open,
  titled "How to play"; its switch shows the saved setting (both ways); the exact bindings in `App.vue`. The feature 6
  tests now count buttons in the stage only (the ?, the ✕ and the switch are elsewhere), and the 3×3 check allows
  `HelpSheet.vue` and looks for `<svg` only in the stage.
- `src/text.test.ts`: the six new words.

The tests were checked against a throwaway build of this spec: all 196 tests pass and `npm run build` is clean. With
the stubs, 23 fail (TopBar 5, HelpSheet 7, BottomSheet 2, useRoll 5, App 4) and the rest pass; `vue-tsc -b` is clean.
`src/roll/save.test.ts` has a timing test ("answers quickly from a cold start", under 500 ms; changed 2026-12-09, Viktor: 100 ms → 500 ms, it tripped under the parallel test run) that can fail when the
machine is busy; it is not this feature's; rerun it alone if it trips.

## Acceptance criteria

- [ ] `npx vitest run src/composables/useRoll.test.ts src/components/TopBar.test.ts src/components/HelpSheet.test.ts
  src/components/BottomSheet.test.ts src/App.test.ts src/text.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] No stub left in `useRoll.ts` or `HelpSheet.vue`.
- [ ] `git diff --stat` touches only `useRoll.ts`, `TopBar.vue`, `HelpSheet.vue`, `BottomSheet.vue`, `App.vue`,
  `text.ts`, the tests listed above, `docs/log.md` and this milestone's docs.
- [ ] `docs/log.md` has its line.
- [ ] Findings of 2026-12-09: `margin-right: -16.5px` in `TopBar.vue`; the tap-outside guard in `BottomSheet.vue`;
  nothing else in either file changes. In `docs/spec.md`, the Next up item "Keep a mouse pull up from closing the
  help sheet (see limits)." and the Known bugs line "With a mouse, pulling the help sheet up … should do nothing." are
  removed, and Next up is renumbered (1. Move the Cloudflare project…, 2. Add a lint step.). No new `docs/log.md` line
  (this PR's line is already at the top; append a short phrase to it only if it reads naturally).
- [ ] `git diff --stat` for the findings touches only `TopBar.vue`, `BottomSheet.vue`, `docs/spec.md`, this spec, the
  milestone README's status line, and (maybe) `docs/log.md`'s top line; the tests are already in place.

By eye, with `npm run dev` and http://localhost:5173 (dev tools' device mode, iPhone 12/13/14, 390×844, touch on),
next to `prototypes/roll/index.html` (serve `prototypes/` or open the file; it opens on the chosen "Roll" layout)
for the look. To start with Hints off: `localStorage.removeItem('tadaroll')` in the console, then reload.

- [ ] The ? is thin, blue, 24px, top right; its glyph's right edge is about as far from the screen's right edge as
  the title's left edge is from the left (≈16px); pressing it shows a faint round grey behind it.
- [ ] A tap on the ? slides the sheet up: grab, "How to play" and ✕, the goal cube (white top, 52px) with the line
  beside it in grey, then the Hints row (dark row, "Hints" over the smaller grey line, grey switch).
- [ ] Tap the Hints row: the switch slides green, and about a quarter second later the sheet closes. Reopen: the
  switch is green. Reload and reopen: still green.
- [ ] Tap it again (off): the switch goes grey and the sheet stays open. Reload: still off.
- [ ] Quickly on then off: the sheet stays open.
- [ ] ✕ closes it; a tap on the dimmed board closes it; Esc closes it (desktop).
- [ ] Pull the grab or the title down: the sheet follows the finger; let go under ~80px and it springs back; past
  80px it closes. Pulling up does nothing. The ✕ still closes it with a tap.
- [ ] With a mouse (device mode off, desktop window): press on the title, drag up over the dimmed board, let go: the
  sheet stays open and doesn't move. Same from the grab, and dragging sideways off the sheet. A click on the dimmed
  board still closes it; a mouse pull down past 80px still closes it.
- [ ] The ?'s ink ends 16px from the screen's right edge (in dev tools, the `<path>`'s box ends ≈17.1px in, which is
  the ink 15.99px in once the 1.16px half-stroke is added).
- [ ] With a keyboard: Tab to the ?, Enter opens the sheet with focus inside it; Tab reaches the ✕ and the switch;
  Space toggles it; Esc closes and focus is back on the ?. VoiceOver reads the switch as "Hints, switch, off/on"
  with the line as its description.
- [ ] Hints on changes nothing on the board yet (feature 8).
- [ ] At 390px nothing scrolls sideways, with the sheet open or closed.

## Changes

- 2026-12-09: With a mouse, a pull up on the sheet's top closed it, because the release over the dimmed board sent the click to the `<dialog>`; a tap outside now needs the press to start outside too.
- 2026-12-09: The ?'s ink ended 16.49px from the screen edge (its bare path 17.65px) instead of 16px; the margin is now -16.5px, worked out from the path and stroke.
