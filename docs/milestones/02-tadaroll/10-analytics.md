# Analytics

Status: done

Milestone 2 "Tadaroll", feature 10. The feature list and its decisions are in `README.md` next to this file (the
`solved` buckets: 1–20, 21–50, 51–100, over 100 rolls); the plan is `docs/plan.md`, section "2. Tadaroll", the
**Analytics** decision. It builds on feature 5 (which kept `track`, Umami's loading and the visit but dropped the 3×3's
events), feature 6 (`scramble`), feature 7 (`setHints`) and feature 8 (`next`, `stepBack`).

## Goal

Tadaroll's own Umami events: `solved` (how many rolls a scramble took, as a bucket, and whether Hints was on),
`scramble` and `hints` (on or off). The visit's turn count, stuck at `'0'` since feature 4, counts rolls again, so
`visit-end` means something. `docs/analytics.md` describes Tadaroll's events instead of the 3×3's.

## Non-goals

- No event per roll, per Next press, per step back, per help-sheet open, or per key.
- No change to the save format (`src/roll/save.ts`), the model, the planner, components, `App.vue`, `main.ts`,
  `env.d.ts`, `startAnalytics`, `createVisit`, `turnsBucket`, `timeBucket` or the `visit-end` event's name and data.
- No user id, `localStorage` data, board, roll ids or raw counts in any event (raw booleans are fine).
- No privacy notice, no `sendBeacon`, no new npm dependency, no `wrangler.jsonc` change.
- `docs/spec.md` is rewritten in feature 11, not here.

## Behavior

Analytics stays off in `npm run dev` and in any build without `VITE_UMAMI_WEBSITE_ID` (unchanged `startAnalytics`): the
calls below still run, `track` finds no `umami` and drops them. A missing or throwing Umami never changes the game.

1. **`solved` `{ rolls, hints }`**, sent from `useRoll`'s `roll` (so a hand roll, a key roll and Next all count) when
   the roll leaves the game `won` and no `solved` has been sent for this scramble yet.
   - `rolls` is `rollsBucket(game.hist.length)` right after the solving roll: the rolls since the scramble, counting
     Next's rolls, and not counting rolls taken back with ⌘Z / Ctrl+Z (the model drops them from `hist`) nor the step
     backs themselves. It is the net count the game already keeps; nothing new is counted for it.
   - `hints` is whether Hints is on at the moment of the solving roll (`true`/`false`), not whether it was on throughout.
   - **Once per scramble.** After a `solved`, rolling off the solved board and back on sends nothing (the model starts a
     new `hist` there, but it is the same scramble); the next `scramble` re-arms it. The guard is in memory, not
     saved: at load it is armed exactly when the loaded board is not solved. So reloading a solved board sends
     nothing; the one known gap (solve, roll off, reload, roll back on: sent again, counted from the roll off) is
     accepted rather than changing the save.
   - **The first load counts.** The fixed first scramble is a real scramble: solving it sends `solved` like any other.
   - Stepping back never sends `solved`: the only solved board a step back can reach is one already counted (a step
     back past a solve is impossible, and a roll off a solve is a new `hist`).
2. **`scramble`** (no data), sent from `useRoll`'s `scramble` when it deals a new board, whatever called it (the
   Scramble pill or Enter). Nothing when it returns early because the board isn't solved. Re-arms `solved`.
3. **`hints` `{ on }`**, sent from `setHints` when the setting changes, `on` the new value. Nothing when it already
   was that way. `setHints` is the one place Hints changes (today only the help sheet's switch calls it), so every
   change is sent and nothing else sends it.
4. **Visit turns.** Every roll counts one `visit.turn()`: hand rolls, key rolls and Next's rolls (all go through
   `roll`). Step backs (⌘Z / Ctrl+Z) don't count, as undos didn't on the 3×3; a scramble and loading don't count.
   `visit-end` keeps its name and `{ turns, time }` data with the same buckets, so the Umami history carries on.
5. **Buckets.** New `rollsBucket(n)`: `0` or less → `'0'` (can't happen for a solve; there for safety), 1–20 →
   `'1-20'`, 21–50 → `'21-50'`, 51–100 → `'51-100'`, 101+ → `'101+'` (ASCII hyphens, like `turnsBucket`).
6. **No 3×3 events.** Nothing in `src/` sends `drill-start`, `drill-done`, `drill-quit` or `hint` (already pinned by
   `src/removed.test.ts`), and `docs/analytics.md` no longer names them as current.

## Design

**`src/analytics.ts`**: add, next to `turnsBucket`,

```ts
/** Rolls to solve a scramble as a range (feature 10's decided buckets). */
export function rollsBucket(rolls: number): string
```

Update the file's header comment if it names the 3×3. Nothing else changes.

**`src/composables/useRoll.ts`**: import `{ rollsBucket, track, visit }` from `../analytics`.

- `let armed = !solved(game.value)` after loading: `solved` can be sent exactly while this is true.
- `roll(id)`: after updating the game and hint, `visit.turn()`; then `if (game.value.won && armed) { armed = false;
  track('solved', { rolls: rollsBucket(game.value.hist.length), hints: hints.value }) }`. Save as now. `next` goes
  through `roll`, so it needs nothing.
- `scramble()`: after the guard and the new game, `armed = true; track('scramble')`.
- `setHints(on)`: after the early return, `track('hints', { on })`; drop the "feature 10 sends the event" comment.
- `stepBack()`: unchanged (no `visit.turn()`, no event).
- Header comment: one line on the events, and `10-analytics.md` in the Specs list.
- Why here and not in components: every board change already passes through `useRoll`, so the button, the keys and
  Next are covered once, and the events are testable without the DOM.

**`docs/analytics.md`**: rewrite for Tadaroll, keeping its shape (Status, Goal, Non-goals, Behavior, Design, …) and its
privacy rules (cookieless, no ids, no `localStorage` data, buckets for counts, nothing in dev or without the website
id, never in the way). Behavior: the script (unchanged), `track` (unchanged), `solved`, `scramble`, `hints`,
`visit-end` (turns are rolls; step backs don't count), the buckets. Drop the drill events, `usePractice`, `usePlayer`
and TopBar's old Scramble, and don't name the 3×3's event names at all (the test checks the file for them; the 3×3
version is in git history and the `tadacube-3x3` tag).

**`docs/log.md`**: one line at the top (date, what changed, "PR to follow").

## Test plan

- `src/analytics.test.ts`: `rollsBucket` at every edge (0, 1, 20, 21, 50, 51, 100, 101, 5000); `docs/analytics.md`
  names `solved`, `scramble`, `hints` and `visit-end` and none of `drill-start`, `drill-done`, `drill-quit`.
- `src/composables/useRoll.test.ts`, new `describe('analytics (feature 10)')`, Umami a spy on `globalThis` and
  `visit.turn` a spy:
  - solving by hand sends one `solved` with the bucket of `hist.length` and Hints off; with Next and Hints on, `hints:
    true` and Next's rolls counted; step backs on the way don't count (net rolls);
  - `rolls` buckets: the first scramble solved in its 12 rolls → `'1-20'`; 30 rolls → `'21-50'`;
  - once per scramble: rolling off and back on sends nothing more; a scramble re-arms it;
  - no `solved` after a reload of a solved board and a roll off and back on; none from stepping back onto a solved
    board;
  - `scramble` sent once when dealt, not when the board isn't solved;
  - `hints` sent with `{ on }` on each change, not when unchanged;
  - `visit.turn()` once per roll and per Next, not for step backs, scrambles or loading;
  - everything keeps working with Umami missing or throwing.
- `src/removed.test.ts` already pins that no 3×3 event is sent from `src/`; unchanged.

## Acceptance criteria

- [ ] `npm test` passes, with `src/analytics.test.ts` and `src/composables/useRoll.test.ts` unchanged.
- [ ] `npm run build` passes.
- [ ] `npm run dev`, http://localhost:5173: DevTools Network shows no request to `umami`.
- [ ] `VITE_UMAMI_WEBSITE_ID=test npm run build && npm run preview`, open the preview URL (opens on the fixed first
      scramble when localStorage is clear): turn Hints on in the help sheet, press Next until solved, press Scramble.
      DevTools Network shows `/api/send` requests carrying `hints` (`on: true`), `solved` (`rolls: '1-20'`, `hints:
      true`) and `scramble` (they may be refused for the unknown id; the request is what's checked). Roll off the
      solved board and back on before scrambling: no second `solved`. Switch tabs and back: `visit-end` with a
      non-zero `turns`.
- [ ] Same preview with `cloud.umami.is` blocked (DevTools request blocking): the game plays with no console errors.
- [ ] `docs/analytics.md` describes Tadaroll's events only; `docs/log.md` has its line; no `.env` committed.
