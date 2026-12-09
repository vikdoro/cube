# Spec

## Purpose

Tadaroll is a small public puzzle game, mobile first: a 2×2 board of cubes, seen from above with their sides folded out. Roll rows and columns until every cube is white side up like the goal cube. It replaced the app's first version, a cube-solving teacher, whose last version is the git tag `tadacube-3x3`.

## Current features

- The board: four bevel cubes, centred under the title, 96% of the width (never taller than the space). A drag on a row or column rolls it one place per cube's width the finger travels, back if it comes back, with the wrap-around slide: the cube leaving one edge slides in from the other.
- First load opens on a fixed full scramble. Scramble (a small blue pill, shuffle icon and the word) shows under the board only once it's solved, and deals a new full random scramble. No levels, move counter or Undo button.
- The top bar: "Tadaroll" on the left, a thin blue ? on the right that opens the help sheet: "How to play", the goal cube, the one line, and the Hints switch ("Shows each roll, one routine at a time"). Turning Hints on saves it and closes the sheet; ✕, a tap outside, Esc or a pull down close it.
- Hints (on, and the board not solved): an arrow on the row or column to roll next, a round Next button that makes the roll, and the progress under it (stage dots, the stage name — "Whites on top", "Half spin", "Quarter spins" — and a box per roll). Step 1 gets every white on top in the fewest rolls; step 2 uses half spins (6 rolls) and quarter spins (5 rolls), the cheapest series. Hand rolls on the plan move it on; a wrong roll mid-routine adds the roll that takes it back; others replan. The thin blue frame (no dimming) shows only in step 2, round the cubes a half or quarter spin changes; step 1 ("Whites on top") has none. A new scramble with Hints on comes planned.
- Keyboard: arrows move a thin white outline (shown once an arrow is used, hidden on a touch or click), Shift+arrow rolls its row or column, ⌘Z / Ctrl+Z steps back (not past the scramble), N makes the next hinted roll, Enter scrambles once solved, ? opens or closes the help sheet, Esc closes it. While the sheet is open only Esc and ? act.
- Saving: the game in progress (where each cube is, its way up, the rolls since the scramble) and the Hints setting, in `localStorage` under `tadaroll`, after each change; a reload carries on. Missing, old (from the first version), broken or impossible data starts fresh; storage that throws leaves the game working, unsaved. The hint is replanned on load.
- Dark theme only, the system font.
- Analytics: Umami, cookieless, production builds with `VITE_UMAMI_WEBSITE_ID` only: `solved` (rolls bucket, Hints on), `scramble`, `hints` (on or off) and `visit-end` (rolls and visible time per visit, as buckets); see `docs/analytics.md`.
- Unit tests: 21 files, 342 tests (`npm test`).

## Next up

Nothing here is approved work yet. Milestones come from `docs/plan.md`; milestone 3 (the menu and plainer hints) is next and not started; ideas wait in `docs/backlog.md`. Smaller tasks:

1. Move the Cloudflare project and domain to the Tadaroll name (in the backlog; ask first, it's deploy config).

## Known bugs and limits

- In real Safari on an iPhone SE the toolbars leave about 553px of height, so the hint's last boxes can still be cut off by about 35px (the short-screen fix covers the 667px device-mode height only). Fixing it means letting the board shrink on short screens, which needs Viktor's say (the board's look is out of scope).
- Progress is per browser (`localStorage`); no accounts, no sync.
- The `solved` event can be sent twice for one scramble: solve, roll off, reload, roll back on (accepted; see `docs/analytics.md`).
- The Cloudflare project is still named `cube` (see Next up).
- No lint step.

## Out of scope

Don't build or change these without asking Viktor:

- The displayed title ("Tadaroll"), the board's look and the rules of the roll (2×2 only, full scrambles, the goal).
- Deploy config (`wrangler.jsonc`), the Cloudflare project and domain, dependencies, and any backend, accounts or ads.
- The hint's two steps and their routines.
- Anything milestone 2 removed (it lives in the tag `tadacube-3x3`).
