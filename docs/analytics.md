# Analytics

Status: done

## Goal

Get a basic picture of how Tadacube is used with Umami: which drills and levels people play, finish or give up on, how often they ask for a hint or scramble the cube, and how many turns and how much time a visit takes. Umami is cookieless and gets no personal data, so no consent banner is needed.

## Non-goals

- Tracking single turns, undos, sheet views or the intro and done sheets.
- Raw numbers for visit turns or time: they are sent as buckets only, which read better in Umami's breakdowns.
- Any user id, `localStorage` progress or other personal data in an event.
- A privacy notice in the app (possible follow-up).
- A `sendBeacon` fallback for the last event of a visit (see Behavior 6; follow-up only if the manual check fails).
- Changing `wrangler.jsonc`, adding npm dependencies, or touching the engine.

## Behavior

1. **The script.** In a production build with `VITE_UMAMI_WEBSITE_ID` set, the app adds Umami's script to the page once, at startup: `<script defer src="{VITE_UMAMI_SRC}" data-website-id="{VITE_UMAMI_WEBSITE_ID}">`. `VITE_UMAMI_SRC` defaults to `https://cloud.umami.is/script.js` (a self-hosted Umami only changes this var). In `npm run dev`, or without the website id, no script is added and nothing is sent. Umami's automatic pageview stays on.
2. **Never in the way.** `track()` sends through `globalThis.umami.track(name, data)`. When Umami is missing (blocked, not loaded yet, dev) or throws, the event is dropped silently, and the app behaves exactly as without analytics.
3. **Drill events** (all from `usePractice`), with `drill` the `DrillKind` and `level` the level number:
   - `drill-start` `{ drill, level }`: every new puzzle (`start`, `nextPuzzle`, the done sheet's level-up). Not on `retry`.
   - `drill-done` `{ drill, level, turns, hints }`: once, when the goal is reached. `turns` is `turnsBucket(moves)`, `hints` the raw hint count.
   - `drill-quit` `{ drill, level, turns }`: when an unfinished drill is replaced by a new puzzle or stopped (`stop`, `resetToSolved`, `startOver`). `turns` is `turnsBucket(moves)`. Not sent when the drill was done, when there was no drill, or on `retry`.
   - `hint` `{ drill, level }`: each time a hint is actually shown (not when `hint()` returns early).
4. **Scramble.** Tapping Scramble in the top bar sends `scramble` (no data).
5. **Turns per visit.** Every turn the player makes counts, in a drill or not. Undos don't count. Drill start positions and the Scramble button set the cube without turns, so they don't count either.
6. **Visit end.** When the page is hidden (tab closed or switched, app switched, screen locked), `visit-end` is sent with `{ turns, time }`: the visit's running totals so far, as buckets. Time counts only while the page is visible. The totals keep growing across hide and show; a visit hidden twice sends `visit-end` twice, the second with the totals so far. A second hide without a show in between sends nothing and adds no time; a show while already visible changes nothing.
7. **Buckets** (ASCII hyphens):
   - `turnsBucket(n)`: `0` → `'0'`, 1–10 → `'1-10'`, 11–50 → `'11-50'`, 51–200 → `'51-200'`, 201+ → `'201+'`.
   - `timeBucket(ms)`: under 30 s → `'<30s'`, 30 s to under 2 min → `'30s-2m'`, 2 min to under 10 min → `'2-10m'`, 10 min and more → `'10m+'`.

## Design

**New `src/analytics.ts`** (no Vue, no DOM at import time):

```ts
type EventData = Record<string, string | number | boolean>
declare global { var umami: { track(name: string, data?: EventData): void } | undefined }

/** Send an event to Umami, or drop it if Umami isn't there. Never throws. */
export function track(name: string, data?: EventData): void
export function turnsBucket(turns: number): string
export function timeBucket(ms: number): string

/** One visit's turns and visible time. `at` is a `performance.now()` time. */
export function createVisit(at: number): { turn(): void; shown(at: number): void; hidden(at: number): void }
/** This page's visit, counted from when the module loads. */
export const visit = createVisit(performance.now())

/** Add Umami's script (production with a website id only) and send `visit-end` when the page is hidden. Called once from main.ts. */
export function startAnalytics(): void
```

- `createVisit`: holds `turns`, `visibleMs` and `shownAt` (`null` while hidden). `hidden(at)` adds `at - shownAt`, sets `shownAt = null` and sends `visit-end`. Why a factory: tests drive time directly; the app uses the one `visit`.
- `startAnalytics`: if `import.meta.env.PROD && import.meta.env.VITE_UMAMI_WEBSITE_ID`, append the script element to `document.head`. Always listen to `document` `visibilitychange`, calling `visit.hidden(performance.now())` or `visit.shown(performance.now())`. Only `visibilitychange` (not `pagehide`): it's the last event mobile browsers fire reliably, and `hidden` ignores a repeat anyway.
- Why the script is added from code, not written in `index.html`: dev and builds without the id send nothing, with no HTML templating.
- Add `VITE_UMAMI_WEBSITE_ID` and `VITE_UMAMI_SRC` to `ImportMetaEnv` in a `src/env.d.ts` (or the existing Vite types file) so the build type-checks.
- Add `.env.example` with both vars, empty id, default src (already allowed by `.gitignore`).

**`src/main.ts`**: call `startAnalytics()` before mounting.

**`src/composables/usePractice.ts`**:
- A small `leave()` helper: if the drill in progress exists and isn't done, `track('drill-quit', …)`. Call it at the top of `begin()` (before replacing the drill) and in `stop()`. `resetToSolved` and `startOver` go through `stop()`.
- `begin()`: `track('drill-start', { drill: next.kind, level: next.level })`.
- `onTurnApplied`: `track('drill-done', …)` where `done` is set.
- `hint()`: `track('hint', …)` after the early returns, where `hints` goes up.

**`src/composables/usePlayer.ts`**:
- `playerTurn`: `if (!undoing) visit.turn()`.
- New `scramble()`, returned from `usePlayer()`: `cube.reset(scramble(cube.state.value))` (the `scramble` from `../cube/drills`, imported under another name) plus `track('scramble')`. Why here: it's the player's own action, and it keeps the event testable outside the component.

**`src/components/TopBar.vue`**: the Scramble button calls `usePlayer().scramble()`; `canScramble` stays as is. Drop the now-unused imports.

**Docs**: in `docs/spec.md`, add an "Anonymous usage analytics (Umami)" bullet to Current features, change "analytics" out of the Out of scope line (leave backend, accounts and ads), and bump the test counts. Top line in `docs/log.md`.

**Deploy (Viktor, outside the PR)**: create the Umami website, then set `VITE_UMAMI_WEBSITE_ID` (and `VITE_UMAMI_SRC` if self-hosting) as a **build** variable in the Cloudflare dashboard, for production only, so preview links don't count. `wrangler.jsonc` doesn't change.

## Test plan

`src/analytics.test.ts` (node environment; `./board` is mocked with a plain fake board, `globalThis.umami` is stubbed with a spy, modules are re-imported fresh per test):

- `turnsBucket` and `timeBucket` at every edge (0, 1, 10, 11, 50, 51, 200, 201; 0, 29 999, 30 000, 119 999, 120 000, 599 999, 600 000 ms).
- `track` calls `umami.track` with name and data; does nothing and doesn't throw without `umami` or when it throws.
- `createVisit`: running totals across two hides, only visible time counts, a repeated hide sends nothing, a repeated show doesn't reset the clock.
- Drill events: `drill-start` on `start` and `nextPuzzle`, none on `retry`; `drill-quit` on replacing or stopping an unfinished drill, none for a done drill or with no drill; `drill-done` once with buckets and hints; `hint` only when shown.
- `usePlayer`: turns count, undos don't (11 turns minus an undo vs 10 turns + 1 undo, read through the `turns` bucket); `scramble()` sends `scramble` and resets the cube.

`startAnalytics` (DOM) is covered by the manual checks.

## Acceptance criteria

- [ ] `npm test` passes, including `src/analytics.test.ts`, with the test file unchanged.
- [ ] `npm run build` passes.
- [ ] `npm run dev`, http://localhost:5173: DevTools Network shows no request to `umami` at all.
- [ ] `VITE_UMAMI_WEBSITE_ID=test npm run build && npm run preview`, open the preview URL: the page has one `<script defer data-website-id="test" src="https://cloud.umami.is/script.js">` in `<head>`; play a drill, take a hint, quit to the logo; in DevTools Network, `/api/send` requests carry `drill-start`, `hint`, `drill-quit` (they may be refused for an unknown id; the request is what's checked). Switch to another tab and back: a `visit-end` request is sent. Report whether it was sent on tab close too; if not, say so rather than adding a fallback.
- [ ] Same preview with the Umami script blocked (DevTools → Network request blocking, `cloud.umami.is`): the app works with no console errors.
- [ ] `docs/spec.md` and `docs/log.md` updated as in Design; `.env.example` added; no `.env` committed.
