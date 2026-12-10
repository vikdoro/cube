# Menu button and menu

Status: done

Milestone 3 "Menu and plainer hints", feature 2. The feature list and its decisions are in `README.md` next to this
file; the plan is `docs/plan.md`, section "3. Menu and plainer hints", points 1–3 and "Decided" (**menu takes over**,
**closing**, **for keyboard and screen reader**, **reduced motion**, **unchanged**). The reference is
`prototypes/roll/index.html`: `.nav h1`, `.burger`, `.takeover`, `.menubody`, `menuBody()`, `act('menu')`,
`act('hints')` and the `#menuView` part of `paint()`. It replaces what milestone 2, feature 7
(`docs/milestones/02-tadaroll/07-help-sheet.md`) put on screen; that spec is history and stays as it is.

## Goal

Two thin blue lines top right replace the ?. A tap makes the menu cover everything under the title: the goal cube
(large), "Drag a row or column to roll it." / "Get every cube like this one." on two lines, and the Hints switch.
Meanwhile the lines turn into a ✕ in the same spot; the ✕ closes the menu and turns back into the lines. The title
stays on screen and can't be selected; it is 24px, with a small solved cube before it as a logo, so the solved
state is always quietly on screen. The app stops showing the help sheet; the menu lives in the bar, next to its
button.

## Non-goals

- **Keys are feature 3's.** `src/roll/keys.ts` and `src/composables/useKeys.ts` keep their logic: the `?` key
  (KeyAction `help`) now opens and closes the menu, because App passes the menu's ref where it passed `help`; the
  other keys do nothing while it is open (`KeyState.sheet`, unchanged). Esc does nothing yet (the sheet's `<dialog>`
  handled it; feature 3 adds it). Only comments in those two files may change ("sheet" → "menu").
- **HelpSheet.vue, BottomSheet.vue and their tests stay** (unused); feature 4 deletes them and the words only they use
  (`HELP_LABEL`, `HELP_TITLE`, `HELP_TEXT`, `CLOSE`). Leave those words in `text.ts`.
- **Short screens are feature 5's.** No new rules for them; App's `@media (max-height: 700px)` stays as it is.
- No change to `useRoll` (the `hints` event is sent by `setHints` as now), the save (the menu being open is not saved),
  the board, Next, Scramble, the progress. No new analytics events.
- `docs/spec.md`, `README.md`, `docs/log.md`, `CLAUDE.md` are not touched (feature 6; `src/docs.test.ts` pins them).
  The milestone-2 specs are not edited.

## Behavior

### The bar and its menu (`TopBar.vue`)

The menu lives in `TopBar.vue`, right after its button: no new component file. `src/docs.test.ts` requires the
README's code layout to name every file in `src/components/`, and the README is not touched until feature 6, so a
new `GameMenu.vue` would fail `npm test`. It also keeps the button and the region it opens together, with both
focus moves in one place. (Feature 6 may split it out and name it in the README if it wants.)

Props `open: boolean; hints: boolean`; emits `menu: []` (the button was pressed; the app toggles), `close: []` (the
Hints timer) and `hints: [on: boolean]`. Markup:

```html
<header class="nav">
  <RollCube :way="SOLVED" class="logo" aria-hidden="true" />        <!-- div.box.logo with five <i> -->
  <h1>{TITLE}</h1>
  <button ref="button" type="button" class="iconbtn burger" aria-label="{open ? CLOSE_MENU : MENU}"
    aria-expanded="{open}" @click="emit('menu')"><span></span><span></span></button>
  <section v-if="open" class="takeover" aria-label="{MENU}">
    <div class="menubody">
      <div class="goal">
        <RollCube :way="SOLVED" class="goalcube" aria-hidden="true" />   <!-- div.box with five <i> -->
        <p>{MENU_LINES[0]}<br>{MENU_LINES[1]}</p>
      </div>
      <button ref="switchrow" type="button" class="switchrow" role="switch" aria-checked="{hints}"
        aria-labelledby="{nameId}" aria-describedby="{noteId}" @click="toggle">
        <span><b id="{nameId}">{HINTS}</b><small id="{noteId}">{HINTS_NOTE}</small></span>
        <i class="switch" aria-hidden="true"></i>
      </button>
    </div>
  </section>
</header>
```

- **The logo** (2026-12-10): the same `RollCube` as the menu's goal cube, solved, right before the `<h1>`. Purely
  decorative: `aria-hidden="true"`, no click handler, no `tabindex`, no role, not a button; the title's accessible
  name stays "Tadaroll" (the cube is outside the `<h1>`). It never moves or changes colour (its way is always
  `SOLVED`, so RollCube's colour transition never runs). Reuse `RollCube`; no new markup or component.
- The button: two empty `<span>`s, no `<svg>`, no `aria-haspopup` (not a popup menu of commands, not a dialog).
  `aria-expanded` renders `"false"` / `"true"`. While closed the bar has one button and no `<section>`.
- **Focus**: `watch(() => props.open, open => …, { flush: 'post' })`: on open `switchrow.value?.focus()`; on close
  `stop()` (any pending Hints timer) and `button.value?.focus()`, whichever way it closed (the ✕, the timer, the `?`
  key). Nothing on mount (the menu is closed then).
- **The switch** (HelpSheet's `toggle()`): emit `hints` with the new setting; if it is on, `setTimeout` 260 ms then
  emit `close` (long enough to see the switch move; then the board shows the first roll). Off leaves the menu open.
  A second tap clears a pending timer (`clearTimeout`), and so do closing and `onBeforeUnmount`, so a menu closed
  another way never gets a late close.
- No words of its own in the template: `TITLE`, `MENU`, `CLOSE_MENU`, `MENU_LINES`, `HINTS`, `HINTS_NOTE` from
  `text.ts`.
- Closing is instant (`v-if`, no leave transition), as in the prototype; only the ✕ turning back animates.
- Header comment: the logo cube, the title, the lines that open the menu and become its ✕, the menu (spec: this file).

CSS (scoped; the prototype's):
- `.nav { …as now, but gap: 10px (was 8px)…; position: relative; z-index: 16; }` (the bar and its menu above the
  stage; 10px is the prototype's gap between the logo and the title)
- `.logo { width: 28px; height: 28px; flex: none; cursor: default; }` and `.logo :deep(.u) { border-radius: 8%; }`
  (the prototype's `.logo` / `.look-bevel .box.mini .u`: the board sizes the top's corner from its width, this cube
  has a fixed size). No `animation`, `transition` or `transform` on `.logo`.
- `h1 { …as now, but font-size: 24px (was 26px)…; font-weight: 700; letter-spacing: -0.02em; user-select: none; -webkit-user-select: none; cursor: default; }`
- `.logo, h1, .burger { position: relative; z-index: 1; }` and `.takeover { …; z-index: 0; }`: inside the bar the
  logo, the title and the button sit above the menu, which covers the screen (the logo too, as in the prototype's
  takeover variant, so the solved cube stays before the title while the menu is open).
- `.iconbtn`, `.iconbtn:active` as now; `.burger { flex: none; }`; `.nav .burger { margin-right: -11px; }`
  (replaces the ?'s `-16.5px`: the lines end at 11 + 22 = 33px of the 44px button, so 16px from the screen edge, as
  the title's left edge starts: the app's 8px padding plus the bar's 8px)
- `.burger span { position: absolute; left: 11px; top: 21px; width: 22px; height: 2px; border-radius: 1px;
  background: currentColor; transition: transform .28s cubic-bezier(.4, 0, .2, 1); }`
- `.burger span:first-child { transform: translateY(-4px); }`, `.burger span:last-child { transform:
  translateY(4px); }` (8px apart)
- `.burger[aria-expanded="true"] span:first-child { transform: rotate(45deg); }`,
  `.burger[aria-expanded="true"] span:last-child { transform: rotate(-45deg); }` (the ✕, same centre)
- `.takeover { position: fixed; inset: 0; z-index: 0; background: var(--bg); display: grid; place-items: center;
  padding: 72px 24px calc(40px + env(safe-area-inset-bottom, 0px)); animation: fade-in .22s ease-out; }`
- `.menubody { width: min(360px, 100%); display: grid; gap: 28px; font-size: 15px; line-height: 1.45; animation:
  rise-in .3s ease-out; }`
- `.goal { display: flex; flex-direction: column; align-items: center; gap: 22px; text-align: center; }`
- `.goalcube { width: 120px; height: 120px; flex: none; }` and `.goalcube :deep(.u) { border-radius: 7px; }` (the
  board's cubes size that corner from the board's width; this cube has a fixed size)
- `.goal p { margin: 0; color: var(--muted); font-size: 17px; line-height: 1.45; }`
- `.switchrow`: HelpSheet's rule with `padding: 14px 16px` and `background: var(--card)` (a card on the black menu);
  `.switchrow span`, `.switchrow small`, `.switch`, `.switch::after`, `[aria-checked="true"] .switch`,
  `[aria-checked="true"] .switch::after` exactly as HelpSheet's.
- `@keyframes fade-in { from { opacity: 0; } }`, `@keyframes rise-in { from { opacity: 0; transform:
  translateY(12px); } }`
- last: `@media (prefers-reduced-motion: reduce) { .burger span { transition: none; } .takeover, .menubody {
  animation: none; } .switch, .switch::after { transition: none; } }`

At 390×553 the content is about 285px tall (cube 120, gap 22, two lines ≈ 49, gap 28, switch card ≈ 66) in the 441px
between the paddings, so it fits without scrolling; feature 5 measures it.

### Where it shows (`App.vue`)

- `const help = ref(false)` becomes `const menu = ref(false)` (closed on every load; never saved), and
  `createKeys(useRoll(), menu)`.
- `<TopBar :open="menu" :hints="hints" @menu="menu = !menu" @close="menu = false" @hints="setHints" />`
- `<main class="stage" :inert="menu">` (no `inert` rendered while closed): the board, Next and Scramble can't be
  pressed, tabbed to or read while the menu is open. The menu covers them anyway.
- `<HelpSheet …/>` and its import go; nothing takes their place after `</main>`. The word `help` is gone from
  `App.vue`, comments included (the top comment says the lines open the menu; the keys list says the `?` key opens
  and closes the menu).

### Words (`src/text.ts`)

Add, before the Hints words:
- `MENU = 'Menu'` (the button while closed, and the menu's name)
- `CLOSE_MENU = 'Close menu'` (the button while open)
- `MENU_LINES: readonly [string, string] = ['Drag a row or column to roll it.', 'Get every cube like this one.']`

`HINTS`, `HINTS_NOTE` are reused. The help sheet's words stay until feature 4.

## Design

Files: `src/components/TopBar.vue`, `src/App.vue`, `src/text.ts`; comments only in `src/roll/keys.ts` /
`src/composables/useKeys.ts` if wanted. No new file in `src/`. Nothing else in `src/` apart from the tests below.

**Why not `<dialog>`**: the button that opens the menu is also its ✕, and it sits in the bar, outside the menu.
`showModal()` makes everything outside the dialog inert, that button included, so the ✕ would have to be a second
button inside the dialog laid exactly over the first, and the lines-to-✕ turn would be split across two elements.
A plain region shown with `v-if`, with `inert` on the `<main>` behind it, does the same with one button: nothing
behind can be pressed, tabbed to or read (`inert` covers pointer, keyboard and screen reader), the bar stays live,
and focus is moved by hand. There is no backdrop or Esc to handle, since nothing shows behind the menu (README: no
tap outside).

**Why a `section` with `aria-label`, not `role="dialog"`**: a dialog whose close button lives outside it is not a
pattern screen readers expect; the button's `aria-expanded` with the named region right after it is the disclosure
pattern, which is what this is. No `aria-controls` (the region exists only while open). In tab and reading order the
switch comes straight after the button, and the inert stage is skipped.

**Why focus the switch**: the plan wants focus in the menu. The switch is its only control: a keyboard player lands
on it with Space ready, and a screen reader reads it with its note. Focusing the region itself would show no ring
and need one more Tab.

## Test plan

Vitest, strings (SSR) and `?raw` sources; literal regexes only (no `new RegExp(variable)`, Semgrep). Focus and the
timer can't run without a DOM: they are pinned in the source and checked by eye.

- `src/components/TopBar.test.ts` (rewritten; describes "the top bar" and "the menu"): the lines button after the
  title, two spans, no `<svg>`/`?`; "Menu" / `aria-expanded="false"` and no menu while closed; "Close menu" /
  `"true"` with the `section` right after the button while open; the props and emits; `<section v-if="open"`; both
  focus moves in a post-flush watch; the lines' CSS, the ✕ rotations, the .28s turn, reduced motion; the lines end
  16px from the screen edge (from `left`, `width`, the margin); the bar above the stage and the title and button
  above the menu; the title can't be selected. The menu: a `section.takeover` named "Menu", `.menubody` with the goal
  (the solved cube, `aria-hidden`, then the two lines with a `<br>`) then the switch, its role, `aria-checked` off
  and on, labelled and described; no words in the template; the 260 ms timer, its clearing; the takeover, body,
  goal, 120px cube, 17px muted text, card switch row, switch, keyframes and reduced-motion CSS. The title (2026-12-10):
  24px, 700, -0.02em, and no 26px left; the logo: the markup between `<header>` and `<h1>` is one `div.box.logo`,
  `aria-hidden`, no button/tabindex/role, the solved colours side by side with `sideColours(SOLVED)`, the `<h1>` still
  just "Tadaroll", `<RollCube :way="SOLVED" class="logo" aria-hidden="true" />` right before `<h1>` in the source;
  `.logo` 28px square, `flex: none`, `cursor: default`, its top's corner 8%, the nav's gap 10px, nothing animating
  `.logo`. Replaces the ?
  tests (`Q_PATH`, `rightmost`, the glyph, the `-16.5px` alignment, `aria-haspopup="dialog"`, `HELP_LABEL`, the
  `help` emit).
- `src/App.test.ts`: the describe "the help sheet (feature 7)" becomes "the menu (milestone 3, feature 2)": the lines
  in the bar named "Menu", not expanded; no `class="takeover"`, `<dialog`, `inert` or help-sheet title on load (Hints
  off and on); the wiring (`menu` ref, TopBar's props and events, `:inert`, nothing after `</main>`, no
  HelpSheet/`help`); `menu` appears in neither `useRoll.ts` nor `save.ts`. In "the keyboard (feature 9)" the keys
  are wired with `menu` instead of `help`.
- `src/text.test.ts`: new "give the menu its words (milestone 3, feature 2)".

Unchanged and still passing: `HelpSheet.test.ts`, `BottomSheet.test.ts`, `keys.test.ts`, `useKeys.test.ts`,
`useRoll.test.ts`, `analytics.test.ts`, `docs.test.ts` (which is why there is no new component and no new test file:
it pins the README's file list and the spec's test-file count).

Checked against a throwaway build of this spec: all 355 tests pass and `npm run build` is clean. Before it, 23 fail
(TopBar 18, App 4, text 1), 332 pass.

## Acceptance criteria

- [ ] `npx vitest run src/components/TopBar.test.ts src/App.test.ts src/text.test.ts` passes without editing the
  tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `grep -n "HelpSheet\|help" src/App.vue` prints nothing.
- [ ] `git diff --stat` touches only `TopBar.vue`, `App.vue`, `text.ts` (comments in `keys.ts` / `useKeys.ts` at
  most), the three tests above and this milestone's docs; no new file in `src/`; `HelpSheet.vue`, `BottomSheet.vue`,
  `docs/spec.md`, `README.md`, `docs/log.md`, `CLAUDE.md` are untouched.

By eye, `npm run dev`, http://localhost:5173, dev tools' device mode at 390×844, next to `prototypes/roll/index.html`.
Fixture: `localStorage.removeItem('tadaroll')` in the console, reload (Hints off, the fixed first scramble).

- [ ] Top left: a small solved cube (28px, white top, blue far, green near, orange left, red right, drawn like the
  board's cubes), 10px before "Tadaroll" in 24px bold. Tapping it does nothing; Tab never stops on it; VoiceOver
  skips it and reads the heading as "Tadaroll". With the menu open it stays where it is, before the title.
- [ ] Top right: two thin blue lines, 8px apart, their right end level with the board's right edge and as far from
  the screen edge as the title's left edge. No ?. Double-click or long-press the title: it doesn't select.
- [ ] Tap the lines: the menu fades in over everything under the title with its content rising slightly; the lines
  turn into a ✕ in the same spot. Centred: the goal cube (120px), the two lines of text, the Hints switch on a card.
- [ ] Tap the ✕: the menu goes and the ✕ turns back into the lines. Reload with it open: it comes back closed.
- [ ] Open it, turn Hints on: the switch goes green and about a quarter second later the menu closes, with the arrow
  and Next showing. Open it again: the switch is on; turn it off: it stays open. Reload: the setting is kept.
  In the network tab, each change sends one Umami `hints` event (on / off) as before.
- [ ] Keyboard: Tab to the lines, Enter: the menu opens with the focus ring on the switch; Tab and Shift+Tab reach
  only the switch and the ✕ (never the board, Next or Scramble); arrows, N, Enter (off the switch) do nothing; Enter
  on the ✕ (or `?`) closes it and the ring is on the lines.
- [ ] VoiceOver: the button reads "Menu, collapsed" then, opened, the focus reads the Hints switch; the board is not
  reachable while open; closed, it reads "Menu" on the button again.
- [ ] Reduced motion (macOS "Reduce motion", or dev tools' rendering emulation): the menu and the ✕ change at once.

## Open questions (with what this spec chose)

- **Means**: a region with `inert` on `<main>`, not `<dialog>` (reason above).
- **Focus on open**: the switch, not the region or the button.
- **Esc** does nothing in this feature (the sheet's dialog handled it); feature 3 adds it. The `?` key opens and
  closes the menu until then.
- **Where the menu lives**: in `TopBar.vue`, not a new `GameMenu.vue`: a new component would fail `docs.test.ts`
  (the README must name every component) and the README waits for feature 6. Feature 6 can split it out.
- **The menu's name** for a screen reader: "Menu", the same word as the closed button.
- **Closing** is instant, as in the prototype; only opening fades and rises.

## Changes

- 2026-12-10: The title is 24px and a small solved cube sits before it as a logo.
- 2026-12-10 (check): the logo joins the title and the button above the menu (`.logo, h1, .burger`), so the menu
  no longer hides it; the Goal already said it is always on screen.
