# Menu button and menu

Status: done

Milestone 3 "Menu and plainer hints", feature 2. The feature list and its decisions are in `README.md` next to this
file; the plan is `docs/plan.md`, section "3. Menu and plainer hints". The reference is `prototypes/roll/index.html`,
variant `logo` (open `file:///Users/viktordorozsmai/dev/cube/prototypes/roll/index.html#logo`): its CSS `.nav h1`,
`.logo`, `.pull`, `.veil.low`, `.bsheet`, `.grab`, `.head`, `.close`, `.bsheet .menubody`, `.goal`, `.switchrow`, and its
JS `HANDLE`, `sheetHTML()`, `menuBody()`, the pull-up / pull-down pointer handlers with `swallow`, and `act('menu' |
'close' | 'hints')`. It replaces what milestone 2, feature 7 (`docs/milestones/02-tadaroll/07-help-sheet.md`) put on
screen; that spec is history and stays as it is.

Built first (2026-12-10) as two thin blue lines top right and a menu that took over the view. Viktor then chose the
prototype's "Logo cube" variant as the main screen: the menu button is a handle near the bottom edge with a ? in it,
and the menu is a sheet from the bottom. This spec now describes that; the lines and the takeover are removed.

Changed 2026-12-10 (Viktor: "turn off hints for now. make the example cube horizontally centered in the how to play
section"): hints are off for now behind one flag, so the menu shows no Hints switch and the focus goes to the ✕; and
the goal cube is centred across the sheet. Everything this spec says about the switch, the 260ms close and Hints on is
**dormant**: kept in the code behind the flag and still true when the flag is turned back on. See "Hints off for now"
under Behavior.

## Goal

The top bar holds only a small solved cube as a logo and the title "Tadaroll" (26px). Near the bottom edge, centred,
a handle (two short grey bars with a small grey ? between them) opens the menu, by a tap or a pull up. The menu is a
sheet from the bottom over a dimming veil: a grab bar, "How to play" with a round ✕, the two how-to lines with the goal
cube centred under them, and the Hints switch (hidden while hints are off for now). It closes by its ✕, a tap on the
veil, a pull down by its top, and Esc.

## Non-goals

- **Keys don't change.** `src/roll/keys.ts` and `src/composables/useKeys.ts` stay as feature 3 left them: Esc toggles
  `menu`, and while it is open only Esc acts. No new key handling in the menu.
- No change to `useRoll` (the `hints` event is sent by `setHints` as now), the save (being open is not saved), the
  board, Next, Scramble, the progress. No new analytics events.
- **The short screens are feature 5's** (`05-short-screens-again.md`): the tightening moves to 700px there. This
  feature adds no media query for height.
- `docs/spec.md`, `docs/plan.md` and `docs/log.md` are left for a later docs step, except the one line `docs.test.ts`
  forces (see Design, "Docs"). Milestone-2 specs are not edited.
- The logo and the title (2026-12-10, commit a5db6c6) are not changed, apart from losing the z-index they needed above
  the takeover.

## Behavior

### The bar (`TopBar.vue`)

No props, no emits. Markup:

```html
<header class="nav">
  <RollCube :way="SOLVED" class="logo" aria-hidden="true" />        <!-- div.box.logo with five <i> -->
  <h1>{TITLE}</h1>
</header>
```

- **The logo**: the same `RollCube` as the menu's goal cube, solved, right before the `<h1>`. Purely decorative:
  `aria-hidden="true"`, no click handler, no `tabindex`, no role, not a button; the title's accessible name stays
  "Tadaroll". It never moves or changes colour (its way is always `SOLVED`).
- No button, no `<section>`, no menu: the bar has no control.
- CSS (scoped): `.nav { display: flex; align-items: center; gap: 10px; padding: 8px 8px 4px; min-height: 56px;
  position: relative; z-index: 16; }` (as now); `.logo { width: 32px; height: 32px; flex: none; cursor: default; }`,
  `.logo :deep(.u) { border-radius: 8%; }`; `h1 { flex: 1; margin: 0; font-size: 26px; font-weight: 700;
  letter-spacing: -0.02em; user-select: none; -webkit-user-select: none; cursor: default; }`. Everything for the lines
  (`.iconbtn`, `.burger`), the takeover, the menu, the switch, the keyframes, the reduced-motion rule and the
  `.logo, h1, .burger` stacking rule goes.
- Header comment: the logo cube and the title (spec: this file); the menu is `GameMenu.vue`.

### The handle and the menu (`GameMenu.vue`, new)

Props `open: boolean; hints: boolean`; emits `menu: []` (the handle was tapped or pulled up; the app toggles),
`close: []` (the ✕, the veil, a pull down, the Hints timer) and `hints: [on: boolean]`. Two root nodes, the handle then
the menu:

```html
<button ref="handle" type="button" class="pull" aria-label="{MENU}" aria-expanded="{open}" inert="{open}"
  @pointerdown="lift" @click="tap">
  <span class="rowq">
    <span class="bar"></span>
    <svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4.9 5.2C5.1 3.6 6.3 2.6 7.9 2.6c1.8 0 3 1.1 3 2.6 0 1.1-.6 1.8-1.5 2.4-1 .6-1.45 1.2-1.45 2.3v.3"/>
      <circle cx="7.95" cy="13.08" r="1.1" fill="currentColor" stroke="none"/>
    </svg>
    <span class="bar"></span>
  </span>
</button>
<div v-if="open" class="veil" @pointerdown="press" @click="tapOutside">
  <section class="bsheet" role="dialog" aria-modal="true" aria-labelledby="{headId}"
    :class="{ pulling: pull !== null }" :style="pull ? { transform: `translateY(${pull}px)` } : undefined">
    <div class="grab" aria-hidden="true" @pointerdown="start"></div>
    <div class="head" @pointerdown="start">
      <h2 id="{headId}">{MENU_TITLE}</h2>
      <button ref="closer" type="button" class="close" aria-label="{CLOSE_MENU}" @click="emit('close')">✕</button>
    </div>
    <div class="menubody">
      <div class="goal">
        <p>{MENU_LINES[0]}<br>{MENU_LINES[1]}</p>
        <RollCube :way="SOLVED" class="goalcube" aria-hidden="true" />   <!-- div.box with five <i> -->
      </div>
      <button v-if="HINTS_ENABLED" ref="switchrow" type="button" class="switchrow" role="switch" aria-checked="{hints}"
        aria-labelledby="{nameId}" aria-describedby="{noteId}" @click="toggle">
        <span><b id="{nameId}">{HINTS}</b><small id="{noteId}">{HINTS_NOTE}</small></span>
        <i class="switch" aria-hidden="true"></i>
      </button>
    </div>
  </section>
</div>
```

- **The handle**: always rendered. `aria-label` is always "Menu"; `aria-expanded` renders `"false"` / `"true"`;
  `inert` is rendered only while open (it sits under the veil then, so it can't be tabbed to or read; the ✕ closes).
  The ? is the prototype's `MARK('q', …)` glyph only (no ✕ glyph: the veil covers the handle while open). No `<svg>`
  other than the ?, no text.
- **Opening**: a click on the handle emits `menu` (a tap, Enter or Space). A pull up: on `pointerdown` on the handle
  while closed, remember the pointer and its `clientY` and listen on `window` for `pointermove`, `pointerup`,
  `pointercancel`; when that pointer is more than 24px above where it started (`clientY - startY < -24`), stop
  listening, set `swallow = true` and emit `menu`. The click that ends that pull (if it reaches the handle) is
  swallowed: `tap()` with `swallow` set clears it and emits nothing. `swallow` is also cleared on every `pointerdown` on
  the handle and when the menu closes, so a later keyboard press on the handle is never eaten.
- **Closing**, each emits `close`: the ✕; a click on the veil outside the sheet, only if the press also started on the
  veil (`press` records `e.target === e.currentTarget`; `tapOutside` checks it and `e.target === e.currentTarget`), so a
  pull down released over the veil, or the pull up that opened it, never closes it; a pull down by the grab bar or the
  head: `start` (one pointer at a time, `window` listeners, not pointer capture, which would retarget the ✕'s click)
  sets `pull` to `max(0, clientY - startY)` as the pointer moves, the sheet follows it (`translateY`, no transition
  while pulling), and on `pointerup` more than 80px down it emits `close`, otherwise (or on `pointercancel`) it springs
  back (`pull = null`). Esc is the keys' (`createKeys` toggles `menu`).
- **The switch** (dormant while hints are off for now: not rendered, see below): emit `hints` with the new setting; if on, `setTimeout` 260ms then emit `close`; off leaves it
  open. A second tap, closing and `onBeforeUnmount` clear a pending timer (`clearTimeout`).
- **Focus**: `watch(() => props.open, open => …, { flush: 'post' })`: on open `(switchrow.value ?? closer.value)?.focus()`
  (the switch when it is there, else the ✕; so the ✕ while hints are off for now); on close
  clear the timer, end any pull (remove the `window` listeners, `pull = null`), clear `swallow`, then
  `handle.value?.focus()`, whichever way it closed. Nothing on mount. `onBeforeUnmount` removes every `window`
  listener and the timer.
- No words in the template except the ✕ glyph: `MENU`, `CLOSE_MENU`, `MENU_TITLE`, `MENU_LINES`, `HINTS`, `HINTS_NOTE`
  from `text.ts`.
- Closing is instant (`v-if`, no leave transition), as in the prototype.
- Header comment: the handle near the bottom edge that opens the menu by a tap or a pull up, and the menu as a sheet
  over a veil, with how it closes (spec: this file). Not a `<dialog>` (see Design).

CSS (scoped; the prototype's values):
- `.pull { position: fixed; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); transform:
  translateX(-50%); appearance: none; border: 0; background: none; width: 160px; min-height: 44px; padding: 8px 0;
  display: grid; justify-items: center; align-content: center; touch-action: none; z-index: 16; color: var(--muted);
  cursor: pointer; }`
- `.rowq { display: flex; align-items: center; gap: 7px; }`
- `.bar { width: 22px; height: 5px; border-radius: 3px; background: #48484a; transition: background-color .2s, width
  .2s; }` and `.pull:active .bar { background: var(--muted); width: 26px; }`
- `.pull svg { display: block; }`
- `.veil { position: fixed; inset: 0; z-index: 20; background: rgba(0,0,0,.6); display: grid; place-items: end center;
  animation: fade-in .24s ease-out; }`
- `.bsheet { width: 100%; max-width: 480px; max-height: 88%; overflow: auto; background: var(--card); border-radius:
  20px 20px 0 0; padding: 8px 20px calc(24px + env(safe-area-inset-bottom, 0px)); font-size: 15px; line-height: 1.45;
  overscroll-behavior: contain; animation: sheet-in .24s ease-out; transition: transform .2s ease-out; }` and
  `.bsheet.pulling { transition: none; }`
- `.grab { width: 36px; height: 5px; border-radius: 3px; background: var(--fill-press); margin: 0 auto 10px; }`
- `.grab, .head { touch-action: none; user-select: none; -webkit-user-select: none; }`
- `.head { display: flex; align-items: center; }`, `h2 { flex: 1; margin: 0; font-size: 20px; font-weight: 700; }`
- `.close { appearance: none; border: 0; width: 30px; height: 30px; border-radius: 50%; background: var(--fill);
  color: var(--muted); font: 600 15px var(--sans); display: grid; place-items: center; padding: 0; cursor: pointer; }`
- `.menubody { display: grid; gap: 16px; padding-top: 14px; }`
- `.goal { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }` (the lines first, full width,
  left-aligned, as now), `.goalcube { width: 52px; height: 52px; flex: none; align-self: center; }` (2026-12-10: the
  cube sat at the left edge because `.goal` lines its items up at the start; `align-self: center` centres it across the
  sheet's content box, whose padding is 20px both sides, so it is centred in the sheet; no margin),
  `.goalcube :deep(.u) { border-radius: 8%; }` (the board sizes that corner from its width; this cube is fixed),
  `.goal p { margin: 0; color: var(--muted); }`
- `.switchrow { appearance: none; border: 0; width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px
  14px; border-radius: 14px; background: var(--bg); color: inherit; font: inherit; text-align: left; cursor: pointer; }`
  (a black row on the card sheet); `.switchrow span`, `.switchrow small`, `.switch`, `.switch::after`,
  `[aria-checked="true"] .switch`, `[aria-checked="true"] .switch::after` exactly as `TopBar.vue` has them now.
- `@keyframes fade-in { from { opacity: 0; } }`, `@keyframes sheet-in { from { transform: translateY(24px); opacity: 0;
  } }`
- last: `@media (prefers-reduced-motion: reduce) { .veil, .bsheet { animation: none; } .bar, .switch, .switch::after {
  transition: none; } }`

### Hints off for now (2026-12-10)

- **The flag**: a new file `src/flags.ts`, one export: `export const HINTS_ENABLED = false`, with a comment saying hints
  are off for now (2026-12-10) and that `true` turns them back on. Nothing else in the file. Turning hints back on is
  that one line.
- **`useRoll.ts`** imports `{ HINTS_ENABLED } from '../flags'`. `const hints = ref(HINTS_ENABLED && saved.hints)`: a
  saved `hints: true` loads as off (the save is read as before; `readSaved`/`save.ts` don't change). `setHints` returns
  at once while the flag is off (`if (!HINTS_ENABLED || hints.value === on) return`): no change, no write, no `hints`
  event. Everything else stays: with `hints` false the hint is always null, so no arrow, frame, Next or progress shows,
  N does nothing, and each save writes `hints: false` (so a saved on becomes off at the next save; accepted, see Open
  questions). `solved` is sent with `hints: false`. The comment at the top says hints are off for now by the flag.
- **`GameMenu.vue`** imports `{ HINTS_ENABLED } from '../flags'` and renders the switch row only with it
  (`v-if="HINTS_ENABLED"`); the goal is then the last thing in `.menubody`. The ✕ gets `ref="closer"` (`const closer =
  ref<HTMLButtonElement>()`) and the focus goes to it on opening. The `hints` prop, the `hints` emit, `toggle` and the
  timer stay (dormant). The header comment says the switch shows only while hints are on (`HINTS_ENABLED`).
- **`App.vue`**, `keys.ts`, `useKeys.ts`, `hints.ts`, `save.ts`, `HintProgress.vue`, `NextButton.vue`, `RollBoard.vue`:
  unchanged. `text.ts` keeps `HINTS` and `HINTS_NOTE`.
- **The accessibility rules hold**: while the menu is open the stage is inert and the handle inert, so the board, Next
  and Scramble can't be reached; Tab and Shift+Tab reach only the ✕; the focus goes back to the handle on close.

### Where it shows (`App.vue`)

- `const menu = ref(false)` and `createKeys(useRoll(), menu)` as now (closed on every load; never saved).
- `<TopBar />` (no props or events).
- `<main class="stage" :inert="menu">` as now.
- Right after `</main>`, inside `.app`: `<GameMenu :open="menu" :hints="hints" @menu="menu = !menu" @close="menu =
  false" @hints="setHints" />`, imported from `./components/GameMenu.vue`.
- The top comment: the handle near the bottom opens the menu, a sheet over a veil, with the stage inert behind it
  (instead of "the two lines in the bar open the menu, which lives in the bar"). It still says "Esc opens and closes
  the menu" and never says `help`.

### Words (`src/text.ts`)

Add after `CLOSE_MENU`: `MENU_TITLE = 'How to play'` (the menu's heading). `CLOSE_MENU`'s comment becomes "the menu's
✕". `MENU`, `MENU_LINES`, `HINTS`, `HINTS_NOTE` stay. No "sheet" or "help" in `text.ts`.

## Design

Files: `src/components/GameMenu.vue` (new), `src/components/TopBar.vue`, `src/App.vue`, `src/text.ts`; docs lines
below; the tests below. `src/components/RollCube.vue`'s comment ("the goal cube in the menu") stays true.

**Why a new component**: the handle and the menu are no longer in the bar; keeping them in `TopBar.vue` would make the
name lie. The handle and the sheet stay together in one file because the focus goes from one to the other and back,
and the pull up must know when the menu opened. The name avoids "Sheet", which `src/removed.test.ts` still bans as a
file name (`HelpSheet`, `BottomSheet`). Code may be ported from `git show 9259bf2^:src/components/BottomSheet.vue`
(the pull down, the press-outside check, the CSS of `.grab`, `.head`, `.close`).

**Why not `<dialog>` / `showModal()`**: the keys already toggle `menu` on Esc (feature 3) and `preventDefault` it; a
modal dialog also closes itself on Esc, so the two would race (a cancel the app didn't ask for, or a reopen). The
current way already works: `v-if`, `inert` on `<main>` (and now on the handle), focus moved by hand. With the ✕ inside
the sheet, `role="dialog"` + `aria-modal="true"` + `aria-labelledby` the heading is now the right pattern (it was
wrong for the takeover only because its ✕ sat outside it). The bar has no control left, so nothing outside the sheet
can be reached while it is open.

**Why the handle is inert while open**: it is under the veil; without `inert`, Shift+Tab from the ✕ would land on an
invisible button. `aria-expanded` stays for the moment it closes and as the disclosure state.

**Why the flag is its own file (2026-12-10)**: not `text.ts` (that is player-facing words) and not a constant inside
`useRoll.ts` (tests couldn't turn it on). As a module, the tests that cover the dormant hint code mock it on with a
mutable object (`const flags = vi.hoisted(() => ({ HINTS_ENABLED: true })); vi.mock('../flags', () => flags)`), and the
hints-off tests set `flags.HINTS_ENABLED = false`; Vitest's import rewriting reads the flag at use, so it works per
test and across `vi.resetModules`. Two places read it (`useRoll`, `GameMenu`); `useRoll` alone would leave a dead
switch in the menu.

**Docs for hints off (2026-12-10)**: `docs/spec.md` already says so (Hints, menu, Keyboard, Saving, Analytics, the
636px limit, Out of scope; done with this spec). The executor changes `README.md`: the paragraph starting "Hints (on
in the menu)" becomes "Hints (off for now: one flag, `HINTS_ENABLED` in `src/flags.ts`, turns them back on with their
switch in the menu) show …" (rest unchanged), and the row `` `src/text.ts`, `src/analytics.ts` `` becomes
`` | `src/text.ts`, `src/analytics.ts`, `src/flags.ts` | Player-facing wording, Umami events, the hints flag (off for
now) | ``; `CLAUDE.md` line 12 likewise: `` - `src/text.ts`, `src/analytics.ts`, `src/flags.ts`: player-facing
wording, Umami events, the hints flag (off for now). `` `docs/backlog.md` gets "Turn hints back on (`HINTS_ENABLED`
in `src/flags.ts`, off since 2026-12-10)" (done with this spec). And the `- Unit tests:` count in `docs/spec.md`.

**Docs (forced by `src/docs.test.ts`)**: a new component must be named in the README's code layout and in
`CLAUDE.md`'s component list, and a new test file changes the count `docs/spec.md` must state. So, and only this:
- `README.md`, Code layout: the TopBar row becomes `| `src/components/TopBar.vue` | The logo cube and the title |`;
  add after it `| `src/components/GameMenu.vue` | The handle at the bottom and the menu it opens |`. No "bottom sheet"
  or "How to play" in either (`docs.test.ts` bans them in the README).
- `CLAUDE.md` line 11: `` `GameMenu` `` added to the components list after `` `TopBar` ``.
- `docs/spec.md`: only the `- Unit tests: N files, M tests` line, set to what the final `npm test` prints (expected 20
  files). The rest of `docs/spec.md` (the two blue lines, 640px) is the later docs step's.

## Test plan

Vitest, strings (SSR) and `?raw` sources; literal regexes only (no `new RegExp(variable)`, Semgrep). Focus, pulls and
the timer can't run without a DOM: they are pinned in the source and checked by eye.

- `src/components/GameMenu.test.ts` (new): the handle (one `button.pull` first, "Menu", `aria-expanded` false/true,
  no `inert` closed and `inert` open, the bars and the ? glyph's path, no text); closed renders no veil; open renders
  `div.veil` > `section.bsheet` with `role="dialog"`, `aria-modal`, labelled by the `h2` "How to play"; the grab, the
  head with the ✕ "Close menu", then the goal (52px solved cube, `aria-hidden`, the two lines with a `<br>`) and the
  switch (labelled, described, checked off/on); props and emits; the pull up (> 24px, `window` listeners, `swallow`);
  the pull down (> 80px, grab and head, `window` listeners); the veil's press-outside check; focus to the switch on
  open and to the handle on close in a post-flush watch, clearing timer, pull and swallow; the 260ms timer; no words in
  the template; the handle's, veil's, sheet's, grab's, head's, ✕'s, goal's and switch's CSS; the keyframes and
  reduced motion; no `<dialog>`, `showModal`, `::backdrop`.
- `src/components/TopBar.test.ts` (rewritten): the bar is the logo and the title, no button, no menu, no props or
  emits; the logo tests as before; the title 26px; nothing of the lines or the takeover left.
- `src/App.test.ts`, "the menu (milestone 3, feature 2)": no button in the bar; the handle after `</main>` named "Menu",
  not expanded; no veil, `<dialog` or `inert` on load (Hints off and on); the wiring (`<TopBar />`, `GameMenu` after
  `</main>` with its props and events, `:inert="menu"`).
- `src/text.test.ts`: `MENU_TITLE` is "How to play"; `text.ts` still names no sheet or help.
- `src/removed.test.ts`, "the sheet": the help sheet and the bottom sheet files stay gone and unimported, and no source
  names `HelpSheet`, `BottomSheet`, `showModal` or `::backdrop`; the ban on the words "sheet" and "pull down" goes (the
  menu is a sheet again); the kept-files check names `GameMenu.vue` (with the switch's words) instead of `TopBar.vue`.
- `src/docs.test.ts`, milestone 3's docs: the README's TopBar row names the title and no menu; a `GameMenu.vue` row
  names the handle and the menu.

Added 2026-12-10 (hints off for now, the goal cube centred). The test files that cover the dormant hint code
(`App.test.ts`, `GameMenu.test.ts`, `useRoll.test.ts`, `useKeys.test.ts`) mock `src/flags.ts` on (see Design) and turn
it off per test:
- `src/composables/useRoll.test.ts`, "hints off for now": the import of the flag; a saved Hints on loads off with no
  hint; `setHints(true)` changes nothing, writes nothing and sends no event; a roll makes no hint and saves
  `hints: false`, and Next does nothing.
- `src/composables/useKeys.test.ts`: N does nothing with the flag off and Hints saved on.
- `src/components/GameMenu.test.ts`, "hints off for now": the flag import and `v-if="HINTS_ENABLED"` on the switch;
  with it off the open menu has no switch, no Hints words, and ends with the goal (Vue's SSR leaves a `<!---->` where the switch would be, so the end allows it); `ref="closer"` on the ✕ and
  `(switchrow.value ?? closer.value)?.focus()` (also in the existing focus test). "lays out the body": `.goalcube` has
  `align-self: center` and no margin, `.goal` keeps `align-items: flex-start`, `.goal p` no `align-self`/`text-align`.
- `src/App.test.ts`, "hints off for now": `src/flags.ts` is the one line `export const HINTS_ENABLED = false`; with it
  off and Hints saved on, no arrow, frame, Next or progress.
- `src/docs.test.ts`: the spec's menu line (off for now, focus to the ✕, cube centred), the Hints and Saving lines;
  the README paragraph says off for now with `HINTS_ENABLED`; README and `CLAUDE.md` name `src/flags.ts`.
- `src/roll/hints.test.ts` and every other hint test: untouched, run with the flag on.

Unchanged and still passing: `keys.test.ts`, `useKeys.test.ts`, `useRoll.test.ts`, `analytics.test.ts`, the rest of
`docs.test.ts` (it fails only on the count and the README/CLAUDE.md names until the Docs lines above are done).

## Acceptance criteria

- [ ] `npx vitest run src/components/GameMenu.test.ts src/components/TopBar.test.ts src/App.test.ts src/text.test.ts src/removed.test.ts src/docs.test.ts`
  passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `grep -n "burger\|takeover\|iconbtn" src/components/*.vue src/App.vue` prints nothing.
- [ ] `git diff --stat` touches only `GameMenu.vue` (new), `TopBar.vue`, `App.vue`, `HintProgress.vue` (feature 5's
  change), `text.ts`, their tests, `removed.test.ts`, `docs.test.ts`, `README.md`, `CLAUDE.md`, the one line of
  `docs/spec.md`, and this milestone's docs; `docs/plan.md` and `docs/log.md` are untouched.

By eye, `npm run dev` (if port 5173 is taken, Vite picks the next; stop the server afterwards), dev tools' device mode
at 390×844, next to `file:///Users/viktordorozsmai/dev/cube/prototypes/roll/index.html#logo` at the same size.
Fixture: `localStorage.removeItem('tadaroll')` in the console, reload (Hints off, the fixed first scramble).

- [ ] Top: the 32px solved cube, then "Tadaroll" in 26px bold; nothing at the top right.
- [ ] Bottom centre, 14px above the edge: two short grey bars with a small grey ? between them, 7px apart, no
  background, as in the prototype. Pressing it: the bars go lighter and a little wider.
- [ ] Tap it: the veil dims the screen and the sheet slides up from the bottom (card colour, round top corners): grab
  bar, "How to play" with a round ✕, the 52px goal cube beside the two lines, the Hints switch on a black row.
- [ ] Close it by the ✕, by a tap on the dim area above it, by Esc, and by dragging the grab bar or the title down past
  about 80px (a shorter drag springs back). A drag that ends over the dim area doesn't close it by a click.
- [ ] Press the handle and pull up about 30px: the menu opens and stays open when the finger lifts.
- [ ] (Dormant while hints are off for now; check with `HINTS_ENABLED = true`.) Turn Hints on: the switch goes green and about a quarter second later the sheet closes with the arrow and Next
  showing; off leaves it open; reload keeps the setting; one Umami `hints` event per change as before.
- [ ] Keyboard: Tab to the handle, Enter: the sheet opens with the focus ring on the switch (on the ✕ while hints are
  off for now); Tab and Shift+Tab reach only the switch and the ✕; Esc closes it and the ring is on the handle; arrows, N, Enter do nothing while open.
- [ ] VoiceOver: the handle reads "Menu, collapsed"; open, the dialog "How to play" and the switch are read, the board
  is not reachable.
- [ ] Reduced motion: the veil and the sheet show at once.
- [ ] 390×667 with Hints on: the stage name clears the handle (feature 5).

Hints off for now and the centred cube (2026-12-10):

- [ ] `npx vitest run src/App.test.ts src/components/GameMenu.test.ts src/composables src/docs.test.ts` passes without
  editing the tests; `npm test` and `npm run build` pass.
- [ ] Turning it back on is one line: with `HINTS_ENABLED = true` in `src/flags.ts`, `npm test` still passes (try it,
  then set it back to `false`). The one test that fails then is `App.test.ts`'s "set to false", which pins the file as
  shipped and is updated with the flag when hints come back.
- [ ] By eye, `npm run dev` at 390×844: in the console `localStorage.removeItem('tadaroll')`, reload; make one roll and in the console set Hints on in the save
  (`s = JSON.parse(localStorage.tadaroll); s.hints = true; localStorage.tadaroll = JSON.stringify(s)`), reload: no arrow,
  Next or dots under the board; N does nothing.
- [ ] Open the menu: "How to play", the two lines, the goal cube centred left to right in the sheet (same gap to both
  sheet edges, by eye or dev tools), no Hints switch; the focus ring is on the ✕; Tab stays on the ✕; Esc closes it with
  the ring back on the handle.

## Open questions (with what this spec chose)

- **Means**: no `<dialog>`; `v-if`, `inert`, `role="dialog"` + `aria-modal` (reason above).
- **Component**: a new `GameMenu.vue` holding the handle and the sheet; `TopBar.vue` keeps the logo and the title.
- **The ✕'s name**: "Close menu" (`CLOSE_MENU`, as the lines' ✕ had), not the prototype's "Close".
- **The heading**: "How to play" (`MENU_TITLE`), as the prototype; the menu stays named by it.
- **The handle while open**: inert, with no ✕ glyph (the prototype's ✕ glyph is for its takeover variant only).
- **The veil** fades in over .24s with the sheet (the prototype's veil shows at once; the old sheet's backdrop faded).
- **Focus on open**: the switch, as before; the ✕ while hints are off for now (2026-12-10).
- **A saved Hints on while hints are off** (2026-12-10): loads off and is saved back off at the next save, so turning
  the flag back on later starts everyone with Hints off. Keeping the saved setting untouched would need `useRoll` to
  carry it separately; not worth it for now.
- **Where the flag lives** (2026-12-10): `src/flags.ts`, its own module so the tests can turn it on (see Design).
- **The `hints` prop and emit** stay on `GameMenu` while off (dormant), so turning back on is one line.

## Changes

- 2026-12-10: The title is 24px and a small solved cube sits before it as a logo.
- 2026-12-10 (check): the logo joins the title and the button above the menu (`.logo, h1, .burger`), so the menu
  no longer hides it; the Goal already said it is always on screen.
- 2026-12-10: The two lines top right and the menu that took over the view are replaced by a handle near the bottom
  edge (bars and a ?) that opens the menu by a tap or a pull up, and the menu is a sheet from the bottom over a veil,
  closed by its ✕, the veil, a pull down and Esc (new `GameMenu.vue`; the bar keeps the logo and the title).
- 2026-12-10: After comparing six title and cube sizes on a phone, Viktor chose a 24px title and a 32px logo cube.
- 2026-12-10: "How to play" now reads "Swipe either a row or column to make the cubes roll." and "Goal: get all cubes to look like this one." (simpler words).
- 2026-12-10: The two lines take the full width of the menu, with the goal cube under them (`.goal` is a column, its text balanced so the first sentence breaks at "to make the cubes roll.").
- 2026-12-10: Back to a 26px title with the 32px logo cube, after trying 24px on the preview.
- 2026-12-10: Hints are off for now behind one flag (`HINTS_ENABLED` in `src/flags.ts`): no Hints switch in the menu (focus goes to the ✕), a saved Hints on loads off, and no hint shows; the goal cube is centred across the menu sheet.
