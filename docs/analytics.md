# Analytics

Status: built

Umami events for Tadaroll, from feature 10 (`docs/milestones/02-tadaroll/10-analytics.md`). The 3×3 version of this doc is in git history and the `tadacube-3x3` tag.

## Goal

Get a basic picture of how Tadaroll is used with Umami: how many rolls a scramble takes, whether Hints was on, how often people scramble and switch Hints on or off, and how many rolls and how much time a visit takes. Umami is cookieless and gets no personal data, so no consent banner is needed.

## Non-goals

- Tracking single rolls, Next presses, step backs, key presses or help-sheet views.
- Raw numbers for rolls or time: they are sent as buckets only, which read better in Umami's breakdowns.
- Any user id, `localStorage` data, board, roll ids or other personal data in an event.
- A privacy notice in the app (possible follow-up).
- A `sendBeacon` fallback for the last event of a visit (follow-up only if the manual check fails).
- Changing `wrangler.jsonc`, adding npm dependencies, or touching the model or the save.

## Behavior

1. **The script.** In a production build with `VITE_UMAMI_WEBSITE_ID` set, the app adds Umami's script to the page once, at startup: `<script defer src="{VITE_UMAMI_SRC}" data-website-id="{VITE_UMAMI_WEBSITE_ID}">`. `VITE_UMAMI_SRC` defaults to `https://cloud.umami.is/script.js` (a self-hosted Umami only changes this var). In `npm run dev`, or without the website id, no script is added and nothing is sent. Umami's automatic pageview stays on.
2. **Never in the way.** `track()` sends through `globalThis.umami.track(name, data)`. When Umami is missing (blocked, not loaded yet, dev) or throws, the event is dropped silently, and the game behaves exactly as without analytics.
3. **`solved`** `{ rolls, hints }`: when a roll, by hand, key or Next, leaves the board solved.
   - `rolls` is `rollsBucket` of the rolls since the scramble: Next's rolls count, rolls taken back with ⌘Z / Ctrl+Z don't.
   - `hints` is whether Hints was on at the solving roll.
   - Once per scramble: rolling off the solved board and back on sends nothing; the next `scramble` re-arms it. The guard is in memory, not saved, so reloading a solved board sends nothing. Known gap, accepted: solve, roll off, reload, roll back on sends it again.
   - The fixed first scramble counts like any other.
4. **`scramble`** (no data): when a new board is dealt, from the Scramble pill or Enter. Not when the board isn't solved.
5. **`hints`** `{ on }`: when the Hints setting changes, `on` the new value. Not when it already was that way.
6. **Rolls per visit.** Every roll counts one visit turn: hand rolls, key rolls and Next's. Step backs, scrambles and loading don't.
7. **`visit-end`** `{ turns, time }`: when the page is hidden (tab closed or switched, app switched, screen locked), the visit's running totals so far, as buckets (`turns` counts rolls). Time counts only while the page is visible. The totals keep growing across hide and show; a visit hidden twice sends `visit-end` twice, the second with the totals so far. A second hide without a show in between sends nothing and adds no time; a show while already visible changes nothing.
8. **Buckets** (ASCII hyphens):
   - `rollsBucket(n)`: `0` or less → `'0'` (can't happen for a solve), 1–20 → `'1-20'`, 21–50 → `'21-50'`, 51–100 → `'51-100'`, 101+ → `'101+'`.
   - `turnsBucket(n)`: `0` → `'0'`, 1–10 → `'1-10'`, 11–50 → `'11-50'`, 51–200 → `'51-200'`, 201+ → `'201+'`.
   - `timeBucket(ms)`: under 30 s → `'<30s'`, 30 s to under 2 min → `'30s-2m'`, 2 min to under 10 min → `'2-10m'`, 10 min and more → `'10m+'`.

## Design

**`src/analytics.ts`** (no Vue, no DOM at import time): `track`, `rollsBucket`, `turnsBucket`, `timeBucket`, `createVisit(at)` (turns and visible time; `hidden(at)` sends `visit-end`), `visit` (this page's visit, counted from when the module loads) and `startAnalytics()` (adds the script in production with a website id, and listens to `visibilitychange`, calling `visit.hidden` or `visit.shown`; called once from `main.ts`). Only `visibilitychange`, not `pagehide`: it's the last event mobile browsers fire reliably, and a repeated hide is ignored anyway. The script is added from code, not written in `index.html`, so dev and builds without the id send nothing, with no HTML templating.

**`src/composables/useRoll.ts`** sends the events and counts the turns: `roll` calls `visit.turn()` and sends `solved` while an in-memory guard is armed (armed at load unless the board is solved, and by each scramble); `scramble` sends `scramble`; `setHints` sends `hints`. Why here and not in components: every board change already passes through `useRoll`, so the button, the keys and Next are covered once, and the events are testable without the DOM. `stepBack` sends nothing.

**Deploy (Viktor, outside the PR)**: create the Umami website, then set `VITE_UMAMI_WEBSITE_ID` (and `VITE_UMAMI_SRC` if self-hosting) as a **build** variable in the Cloudflare dashboard, for production only, so preview links don't count. `wrangler.jsonc` doesn't change.

## Test plan

- `src/analytics.test.ts`: `rollsBucket`, `turnsBucket` and `timeBucket` at every edge; `track` sends, and doesn't throw without Umami or when it throws; `createVisit`'s running totals; this doc names Tadaroll's events only.
- `src/composables/useRoll.test.ts`, "analytics (feature 10)": `solved` once per scramble with its bucket and Hints flag, `scramble`, `hints`, visit turns, and everything working with Umami missing or throwing.
- `startAnalytics` (DOM) is covered by the manual checks.

## Manual checks

- `npm run dev`: DevTools Network shows no request to `umami`.
- `VITE_UMAMI_WEBSITE_ID=test npm run build && npm run preview`: `/api/send` requests carry `hints`, `solved` and `scramble` (they may be refused for an unknown id; the request is what's checked). Switching tabs and back sends `visit-end`. Report whether it was sent on tab close too; if not, say so rather than adding a fallback.
- The same preview with `cloud.umami.is` blocked: the game plays with no console errors.
