# Tap to skip

Status: done

Milestone 1 "Opening", feature 5. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening". Features 2–4 play the opening (`useOpening`, `CubeOpening.vue`), type
the title and handle reduced motion; `finish()` already ends a started opening.

## Goal

A tap or click anywhere, or any key, during the opening ends it at once: the live board and
"Tadacube" show within a frame. The input that skips does only that: it doesn't turn or roll the cube, press a top bar
button, or (for a key) do anything as it repeats or comes up. Right after, everything takes input as usual. Nothing is
remembered: the next load plays the full opening again (changed 2026-12-07).

## Non-goals

- Analytics for a skip (backlog).
- Any change to `src/opening.ts`, `useOpening.ts` (its `finish()` is the seam and already right), `TopBar.vue`,
  `App.vue`'s keyboard wiring, the title's look, or `flatcube`.
- A skip button, a hint that tapping skips, or a fade on skip (it cuts straight to the end, which is the board).
- Skipping by scroll wheel, focus or hover; reduced motion (no opening, nothing to skip).
- The ~3 px shift of "adacube" at the opening's end (the "Ta" kerning finding from feature 3).
- Removing `src/demo/` (feature 6); `docs/spec.md` (feature 6).
- No new dependencies (no DOM test environment).

## Behavior

1. **What skips**: while the opening plays, the first `pointerdown` anywhere on the page (any button, mouse, touch or
   pen; on the board, a top bar button, empty space) or the first `keydown` of any key (arrows, turn keys, Space,
   Enter, Tab, Escape, a modifier alone, all of them) calls `opening.finish()`.
2. **At once**: `finish()` is synchronous; the next frame has no `svg.opening`, the board visible and not inert, and
   the plain `button.logo` "Tadacube". No fade, no remaining timeline.
3. **The skipping tap does nothing else**: its own `pointermove`s, its `pointerup` (or `pointercancel`) and the one
   `click` that follows its up are stopped before the app sees them. So a tap on the board doesn't roll it, a drag
   doesn't turn it, and a tap on the logo, or where the hidden Practice and Scramble are (feature 2 keeps their place
   with `visibility: hidden`), skips but doesn't open the sheet, scramble or start over, even though the buttons are
   visible by the time its click arrives (this tap arrived before the opening ended).
   - The owed click is dropped as soon as any other `pointerdown` or `keydown` arrives, so a drag that never clicks
     can't eat a later real tap. A `pointercancel` owes no click.
   - Other pointers are not affected: a second finger after the skip works normally.
   - A `pointerdown` from the skipping pointer's id after the skip (its up was lost) goes through and lets it go.
4. **The skipping key does nothing else** (Decisions: "the key does nothing else"): its auto-repeat `keydown`s and its
   `keyup` are stopped; the keyboard handler (`attachKeyboard`, which doesn't check `repeat`) never sees them, so a
   held arrow doesn't roll the board once it is live. A fresh (non-repeat) `keydown` of the same key means its up was
   lost: it goes through. Other keys go through.
5. **Defaults**: skipping and stopped events get `preventDefault()` (no scroll, no Space/Enter pressing a focused
   button, no Tab moving focus), except key events with Ctrl, ⌘ or Alt held, which keep the browser's default so
   reload, zoom and tab switching still work. They are still stopped from reaching the app.
6. **While playing**, every other input event the guard listens to (`pointermove`, `pointerup`, `pointercancel`,
   `click`, `keyup`) is stopped without skipping. (The app already ignores them; this just keeps it one rule.)
7. **After the skip** (and after a natural end, and with reduced motion), the guard passes everything once nothing
   from the skip is pending. The board, keyboard, logo, Scramble and Practice work as usual.
8. *(Removed 2026-12-07: a skip used to count as seen and save `opening` = `{"seen":true}`; nothing is saved now
   and the next load plays the full opening again, see `04-short-opening.md`.)*

## Design

### `src/openingSkip.ts` (new, pure; stubs in place)

```ts
export type SkipInput =
  | { type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel'; pointerId: number }
  | { type: 'click' }
  | { type: 'keydown'; code: string; repeat: boolean }
  | { type: 'keyup'; code: string }
export type SkipVerdict = 'skip' | 'swallow' | 'pass'
export interface SkipGuard { handle(e: SkipInput, playing: boolean): SkipVerdict; readonly idle: boolean }
export function createSkipGuard(): SkipGuard
export function keepsBrowserDefault(e: { ctrlKey: boolean; metaKey: boolean; altKey: boolean }): boolean
```

State: a set of held pointer ids, a set of held key codes, and `clickOwed: boolean`.

`handle(e, playing)`:
- **playing**: `pointerdown` → add its id to the held pointers, `'skip'`; `keydown` → add its code to the held keys,
  `'skip'`; anything else → `'swallow'` (held sets unchanged).
- **not playing**:
  - `pointerdown`: clear `clickOwed`; if its id is held, let it go; `'pass'`.
  - `pointermove`: `'swallow'` if its id is held, else `'pass'`.
  - `pointerup`: if its id is held, let it go, set `clickOwed`, `'swallow'`; else `'pass'`.
  - `pointercancel`: if its id is held, let it go, `'swallow'` (no click owed); else `'pass'`.
  - `click`: if `clickOwed`, clear it, `'swallow'`; else `'pass'`.
  - `keydown`: clear `clickOwed`; if its code is held: repeat → `'swallow'`, not a repeat → let it go, `'pass'`;
    else `'pass'`.
  - `keyup`: if its code is held, let it go, `'swallow'`; else `'pass'`.
- `idle`: no held pointers, no held keys, no click owed.

`keepsBrowserDefault`: `ctrlKey || metaKey || altKey`.

Why pure: there is no DOM test setup and no `@vue/test-utils`; all of the "does nothing else" rules live here and are
unit-tested, leaving the component a thin adapter checked headless.

Why `pointerdown`, not `click`: it skips on touch, in the same frame, and also for a drag (which may never click).
Skipping on `pointerdown` means the rest of the same gesture arrives after the board is live; the guard stops it.
(The board only acts on gestures that began with a `pointerdown` on its own `svg`, and while playing it is `inert`
so it never got that one; the guard stops the rest anyway, so this doesn't rely on engine internals.) The top bar
buttons are not inert, and their `click` arrives after `playing` turned false (Practice and Scramble are visible
again by then), so the owed click is what keeps Practice/Scramble/logo from being pressed.

Why no timer for the owed click: it is cleared by the next `pointerdown`/`keydown`, which every real new input starts
with, so it can't eat a real tap however long it waits.

### `src/components/CubeOpening.vue`

- `const guard = createSkipGuard()`.
- One handler for all events: map the DOM event to a `SkipInput` (`pointerId`; `code`, `repeat`), take the verdict
  with `guard.handle(input, playing.value)` (read `playing` before acting):
  - `'skip'`: `opening.finish()`.
  - `'skip'` or `'swallow'`: `e.stopImmediatePropagation()`, and `e.preventDefault()` unless it is a `KeyboardEvent`
    and `keepsBrowserDefault(e)`.
  - Then, if `!playing.value && guard.idle`, remove the listeners.
- In `onMounted`, after `opening.start(...)`, only if `playing.value`: `window.addEventListener(type, handler,
  { capture: true })` for `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`, `keydown`, `keyup`.
  Window capture runs before every other listener in the app, including `attachKeyboard`'s (on `document`) and the
  board's and buttons' own, so a stopped event never reaches them.
- Also remove them when the opening ends naturally and the guard is idle (e.g. a `watch(playing)` that removes them
  if `!playing && guard.idle`), and in `onBeforeUnmount`. Removing is tidiness only; the guard passes everything when
  idle and not playing.
- Update the file's top comment to mention the skip. Nothing else in the template or styles changes.

### Docs

- `docs/log.md`: one line at the top (date, what changed, PR link).
- This folder's `README.md`: the workflow sets feature 5's `Status:`.

## Test plan

- `src/openingSkip.test.ts` (new; Vitest, node environment, no `node:*` imports, so no `tsconfig.app.json` exclude):
  pointerdown and every kind of key skip while playing; other events are swallowed while playing; the skipping tap's
  moves, up and one click are swallowed after the skip, then the next tap passes whole; an owed click is cleared by a
  new pointerdown or keydown; pointercancel owes no click; other pointers pass; a lost up is recovered on the next
  pointerdown; the skipping key's repeats and up are swallowed, a fresh press of it passes, other keys pass; a tap
  after a key skip passes; with nothing skipped everything passes and the guard stays idle; `keepsBrowserDefault`.
- `src/composables/useOpening.test.ts` (unchanged): already covers `finish()` ending a started opening and typing
  "Tadacube".
- The DOM wiring is checked headless (below).

## Acceptance criteria

- [ ] `npx vitest run src/openingSkip.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] Outside the tests, only `src/openingSkip.ts`, `src/components/CubeOpening.vue` and `docs/log.md` change.
- [ ] Headless (Playwright, `npm run dev`, `http://localhost:5173/`, 390 px wide, real waits; read the board's state
      from its `svg[role=img]` `aria-label`, which names the face in the middle and changes on a roll, and compare a
      board screenshot 1 s after the skip with one from a `reducedMotion: 'reduce'` load, which is the solved,
      unrolled board):
  - fresh context: at 2 s, `page.mouse.click` on a side sticker of the board (one a tap would roll to the middle).
    Within one `requestAnimationFrame` after the click: no `svg.opening`, the title is `button.logo` "Tadacube".
    1 s later: the aria-label still names the solved board's middle face ("top face in the middle"), the screenshot matches, no Undo button, and
    `localStorage.getItem('opening')` is `null`. Then the same tap rolls the board (aria-label changes).
  - fresh context, touch (`hasTouch: true`, `page.touchscreen.tap`) on the board at 2 s: same results.
  - fresh context, a drag across the board starting at 2 s (down, move 80 px, up): skipped at the down, no turn.
  - fresh context, click where Practice is at 2 s with `page.mouse.click` at the centre of its `boundingBox()` (it is
    `visibility: hidden` then, so a `locator.click()` would wait for it to show and only click after the opening
    ends): the opening ends, Practice shows, no sheet opens (no `dialog[open]` after 500 ms); clicking Practice again
    opens it. Same for Scramble (board stays solved; the
    second click scrambles) and the logo (no start-over sheet; then make a few turns, and the second click opens the
    start-over sheet, since on a solved board with no turns the logo's reset shows nothing).
  - fresh context, `keyboard.down('ArrowLeft')` at 2 s, hold 600 ms (repeats), `keyboard.up`: skipped, the board
    isn't rolled; then `ArrowLeft` once rolls it. Same with `KeyS` (no turn, no Undo button) and `Space`.
  - reload after a skip: the full opening plays again (title "cube" at 1 s).
  - `reducedMotion: 'reduce'`: a tap on a side sticker at 200 ms rolls the board (nothing is swallowed).
  - no page errors or console errors in any of the above.
- [ ] `docs/log.md` has its line.

## Open questions (defaults chosen)

- A tap on the logo, or where the hidden Practice and Scramble are, during the opening skips but doesn't press the
  button (that tap came before the end). A second tap presses it.
- Skip on `pointerdown` (not `click`), so touch skips in the same frame and a drag skips too; the rest of that gesture
  is stopped.
- Browser shortcuts (Ctrl, ⌘ or Alt held) still skip and are kept from the app, but keep their browser default, so
  ⌘R reloads and ⌘+ zooms. A plain key (including Tab, F-keys) has its default prevented.
- The skipping key's repeats and keyup are stopped until its keyup; a later fresh press of the same key works even if
  the keyup was lost (e.g. the window lost focus).
- Only the one click after the skipping pointer's up is owed, and only until the next pointerdown or keydown; no
  timer.
- Right and middle mouse buttons skip too ("a click anywhere"); the context menu they may open is left alone.

## Changes

- 2026-12-07: Practice and Scramble are hidden during the opening (feature 2); a tap where they are still skips
  and doesn't press them.
- 2026-12-07: Every load plays the full opening (Viktor: the short version didn't work visually), so a skip no
  longer counts as seen and nothing is saved; see `04-short-opening.md`.
- 2026-12-07: The title reads lower-case "cube" from the start (feature 3), so the checks expect "cube", not "Cube".
