# Esc for the menu

Status: done

Milestone 3 "Menu and plainer hints", feature 3. The feature list and its decisions are in `README.md` next to this
file; the plan is `docs/plan.md`, section "3. Menu and plainer hints", "Decided" (**Esc opens the menu too**,
**closing**). The menu itself is feature 2 (`02-menu-button-and-menu.md`). The reference is
`prototypes/roll/index.html`, its keydown handler (`Escape` → `act('menu')`). The keyboard was built in milestone 2,
feature 9 (`docs/milestones/02-tadaroll/09-keyboard.md`); that spec is history and stays as it is.

## Goal

Esc opens the menu and closes it, the usual menu key in games. The `?` key goes with the ? icon. The other keys do
nothing while the menu is open, as now. The code stops calling the menu a help sheet: the key action, the key state
and `createKeys`' parameter are named `menu`.

## Non-goals

- `HelpSheet.vue`, `BottomSheet.vue` and their tests are not touched (feature 4 deletes them).
- `docs/spec.md`, `README.md`, `CLAUDE.md`, `docs/log.md` are not touched (feature 6). The README's key list still
  names `?` until then; `src/docs.test.ts` only checks that the README's key paragraph names `?` and `Esc`, never
  against `keys.ts`, so it keeps passing and is not changed.
- No change to `GameMenu.vue` (its post-flush watch already moves focus to the handle and clears a pending Hints timer
  however the menu closes, Esc included), `useRoll`, the save, analytics, the other keys' meanings.
- Milestone-2 specs are not edited.

## Behavior

`keyAction(e, s)` in `src/roll/keys.ts`, in this order:

1. ⌘Z / Ctrl+Z (no Shift, no ⌥): `back`, or null while the menu is open. Unchanged.
2. Any ⌘, Ctrl or ⌥: null (left to the browser). So ⌘Esc, Ctrl+Esc, ⌥Esc do nothing.
3. **`Escape`**: `{ type: 'menu' }`, or null if `e.repeat` (holding Esc down acts once and the menu doesn't flicker).
   Shift doesn't matter. It acts whether the menu is open or closed, whether the outline shows or not, and wherever
   focus is (`onButton` doesn't matter): on the page or board, the handle, the Hints switch or the ✕ in the menu.
4. While the menu is open: null for every other key.
5. The rest as now (arrows, Shift+arrow, N, Enter with its repeat and focused-button rules).

`?` (with or without Shift) falls through to "means nothing": null, so the browser keeps it and nothing happens.

`attachKeys` is unchanged: a field being typed in still keeps every key (there is none in the app), and a key that
means nothing isn't `preventDefault`ed. An Esc that acts is (`preventDefault`), as every action is.

`createKeys(player, menu)` in `src/composables/useKeys.ts`: `{ type: 'menu' }` toggles `menu.value`; the state it
hands `attachKeys` is `{ selected, shown, menu: menu.value }`.

After Esc closes the menu, focus is on the handle: `GameMenu.vue`'s watch on `open` does that for any close, and
also clears a Hints timer still pending (Hints turned on, then Esc within 260 ms: the menu closes once, no late close).

## Design

Small, mechanical rename plus one rule. Files: `src/roll/keys.ts`, `src/composables/useKeys.ts`, `src/App.vue`
(one comment), and the tests below.

`src/roll/keys.ts`:
- `KeyAction`: `| { type: 'help' }` → `| { type: 'menu' }` (comment: open the menu, or close it if open).
- `KeyState`: `sheet: boolean` → `menu: boolean` (whether the menu is open). Every `s.sheet` → `s.menu`.
- Replace the `?` line and its comment with:
  ```ts
  // Esc, the usual menu key in games, opens and closes it; a held one repeats, which would flicker the menu
  if (e.key === 'Escape') return e.repeat ? null : { type: 'menu' }
  ```
  It stays after the "any modifier means no" line and before `if (s.menu) return null`.
- The words `help` and `sheet` appear nowhere in the file (comments included). The header may add this spec to its
  `Spec:` line.

`src/composables/useKeys.ts`: parameter `help: Ref<boolean>` → `menu: Ref<boolean>`; `case 'menu': menu.value =
!menu.value`; state `menu: menu.value`. No `help` or `sheet` left. The header may add this spec.

`src/App.vue`: in the top comment's keys list, `? opens and closes the menu` → `Esc opens and closes the menu`.
Nothing else (it already passes `menu` to `createKeys`).

Why Esc toggles rather than only closing: the plan's decision (Viktor: an industry-standard key; Esc is the menu key
in games). Why repeat is ignored: a held Esc fires keydown repeatedly, which would open and close the menu in turn.
Why the rename: `help` / `sheet` name things feature 4 deletes; the keys now drive the menu.

## Test plan

Vitest; pure module and composable on fake event targets (no DOM); `App.vue` read as text. Literal regexes only.

- `src/roll/keys.test.ts` (milestone-2 test, updated): `state()` uses `menu`; Esc → `menu` closed and open, outline
  hidden, on a button, with Shift; Esc with repeat → null; `?` → null in every state; with the menu open only Esc acts
  (arrows, Shift+arrow, ⌘Z, Ctrl+Z, N, Enter, `?`, Space → null); ⌘/Ctrl/⌥ + Esc → null, menu open or closed; the
  listener reports Esc as `menu`, reads `st.menu`, leaves `?` and a held Esc to the browser (no `preventDefault`);
  the source has no `help` / `sheet` and has `{ type: 'menu' }` and `menu: boolean`. Replaces the `?` tests and the
  "Esc is the sheet's own" / "Esc means nothing" cases.
- `src/composables/useKeys.test.ts` (milestone-2 test, updated): the ref is `menu`; Esc opens and closes it and is
  `preventDefault`ed; Esc on a `BUTTON` (the handle, Hints switch) and a `DIV` toggles it; a held Esc opens it once
  and its repeats aren't `preventDefault`ed; ⌘/Ctrl/⌥ + Esc do nothing; `?` does nothing either way; with the menu
  open no key rolls, steps back, nexts, scrambles or shows the outline, then Esc closes it; the source takes
  `menu: Ref<boolean>` and has no `help` / `sheet`.
- `src/App.test.ts`: in "the keyboard (feature 9)", the top comment says "Esc opens and closes the menu" and no
  "? opens".

Unchanged: `docs.test.ts` (see Non-goals), `GameMenu.test.ts` (focus on close is pinned there),
`HelpSheet.test.ts`, `BottomSheet.test.ts`.

Checked against a throwaway build of this spec: all 364 tests pass and `npm run build` is clean. Before it, 16 fail
(keys 9, useKeys 6, App 1), 348 pass.

## Acceptance criteria

- [ ] `npx vitest run src/roll/keys.test.ts src/composables/useKeys.test.ts src/App.test.ts` passes without editing
  the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `grep -n "help\|sheet" src/roll/keys.ts src/composables/useKeys.ts` prints nothing.
- [ ] `git diff --stat` touches only `keys.ts`, `useKeys.ts`, `App.vue`, the three tests above and this milestone's
  docs; `HelpSheet.vue`, `BottomSheet.vue`, `docs/spec.md`, `README.md`, `docs/log.md`, `CLAUDE.md` are untouched.

By eye, `npm run dev`, http://localhost:5173, desktop browser. Fixture: `localStorage.removeItem('tadaroll')` in the
console, reload (Hints off, the fixed first scramble).

- [ ] Click the board, press Esc: the menu opens with the focus ring on the Hints switch (on the ✕ while hints are off for now, 2026-12-10). Esc again: it closes and the
  ring is on the handle at the bottom.
- [ ] Tab to the handle, Esc: opens; Esc: closes, ring on the handle.
- [ ] Hold Esc down for a second: the menu opens once and stays open, no flicker.
- [ ] With the menu open: arrows, Shift+arrow, ⌘Z, N, Enter (focus off the switch), `?` do nothing to the board.
- [ ] Menu closed: `?` and Shift+`?` do nothing.
- [ ] (Only with hints on, `HINTS_ENABLED` in `src/flags.ts`.) Open the menu, turn Hints on and press Esc at once: the menu closes once, the ring is on the handle, the first
  roll shows.

## Open questions (with what this spec chose)

- **Shift+Esc** counts as Esc (Shift was never a modifier for the menu key; only ⌘/Ctrl/⌥ hand it to the browser).
- **Fields being typed in** still keep Esc (`focusKind` 'typing'); the app has none, so this changes nothing.
- **Esc in fullscreen**: the browser exits fullscreen itself and the page may also see the key and toggle the menu;
  left as is (the app has no fullscreen mode).

## Changes

- 2026-12-10: The menu is opened by the handle at the bottom and is a sheet (`GameMenu.vue`, feature 2's change), so
  focus returns to the handle after Esc; the keys themselves don't change.
