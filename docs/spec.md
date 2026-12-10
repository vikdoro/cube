# Spec

## Purpose

Tadaroll is a small public puzzle game, mobile first: a 2×2 board of cubes, seen from above with their sides folded out. Roll rows and columns until every cube is white side up like the goal cube. It replaced the app's first version, a cube-solving teacher, whose last version is the git tag `tadacube-3x3`.

## Current features

- The board: four bevel cubes, centred under the title, 96% of the width (never taller than the space). A drag on a row or column rolls it one place per cube's width the finger travels, back if it comes back, with the wrap-around slide: the cube leaving one edge slides in from the other. On screens up to 700px tall the space under the board is a little tighter, so the hint's stage name clears the handle (the board doesn't change).
- First load opens on a fixed full scramble. Scramble (a small blue pill, shuffle icon and the word) shows under the board only once it's solved, and deals a new full random scramble. No levels, move counter or Undo button.
- The top bar: a small solved cube as a logo, then "Tadaroll" at 26px (it can't be selected). It has no buttons.
- The menu: a handle near the bottom edge, two grey bars with a small ? between them, opens it by a tap or a pull up. It is a sheet from the bottom over a dimming veil: "How to play" with a ✕, then "Swipe either a row or column to make the cubes roll." and "Goal: get all cubes to look like this one." across the full width with the goal cube centred under them. The Hints switch ("Shows each roll, one routine at a time") is hidden while hints are off for now (see Hints). It closes by its ✕, a tap on the veil, a pull down by its top (a short one springs back) or Esc. With hints back on, turning Hints on saves it and closes the menu a moment later, so the first roll shows; off leaves it open. The menu is closed on a first visit and after a reload (being open isn't saved). While it is open the board, Next and Scramble can't be reached by touch, keyboard or screen reader; focus moves to the ✕ (to the switch when hints are on), and back to the handle when it closes. It fades and slides in (at once with reduced motion) and closes at once.
- Hints are off for now (2026-12-10): one flag, `HINTS_ENABLED` in `src/flags.ts`, is false, so none of this shows, the menu has no switch and a saved Hints on loads off; setting it to `true` brings it all back (the planner, its code and tests stay). With the flag on, Hints (on, and the board not solved): an arrow on the row or column to roll next, a round Next button that makes the roll, and the progress under it: a dot per stage, all one size (the current one blue, finished ones a dimmer blue, later ones grey), and the stage name ("Whites on top", "Half spin", "Quarter spins"). Step 1 gets every white on top in the fewest rolls; step 2 uses half spins (6 rolls) and quarter spins (5 rolls), the cheapest series. Hand rolls on the plan move it on; a wrong roll mid-routine adds the roll that takes it back, shown only by the arrow on the board; others replan. The thin blue frame (no dimming) shows only in step 2, round the cubes a half or quarter spin changes; step 1 ("Whites on top") has none. A new scramble with Hints on comes planned.
- Keyboard: arrows move a thin white outline (shown once an arrow is used, hidden on a touch or click), Shift+arrow rolls its row or column, ⌘Z / Ctrl+Z steps back (not past the scramble), N makes the next hinted roll (nothing while hints are off), Enter scrambles once solved, Esc opens and closes the menu (holding it down doesn't flicker it); the `?` key does nothing. While the menu is open only Esc acts.
- Saving: the game in progress (where each cube is, its way up, the rolls since the scramble) and the Hints setting, in `localStorage` under `tadaroll`, after each change; a reload carries on. Missing, old (from the first version), broken or impossible data starts fresh; storage that throws leaves the game working, unsaved. The hint is replanned on load. While hints are off for now a saved Hints on loads off and is saved back off.
- Dark theme only, the system font.
- Analytics: Umami, cookieless, production builds with `VITE_UMAMI_WEBSITE_ID` only: `solved` (rolls bucket, Hints on), `scramble`, `hints` (on or off; never sent while hints are off for now) and `visit-end` (rolls and visible time per visit, as buckets); see `docs/analytics.md`.
- Unit tests: 20 files, 395 tests (`npm test`).

## Next up

Nothing here is approved work yet. Milestones come from `docs/plan.md`, which has none after milestone 3; ideas wait in `docs/backlog.md`. Smaller tasks:

1. Move the Cloudflare project and domain to the Tadaroll name (in the backlog; ask first, it's deploy config).
2. Remove the unused `.btn`, `.chips` and `.actions` rules from `src/style.css`, left over from the first version (no component uses them).

## Known bugs and limits

- With Hints on (dormant while hints are off for now), on screens under about 636px tall the handle at the bottom overlaps the hint's dots and stage name; Viktor accepted this on 2026-12-10. Under about 535px the stage name is also cut off, by about 18px at 390×500 (measured in milestone 3, feature 5). Fixing either means letting the board shrink on short screens, which needs Viktor's say (the board's look is out of scope).
- Progress is per browser (`localStorage`); no accounts, no sync.
- The `solved` event can be sent twice for one scramble: solve, roll off, reload, roll back on (accepted; see `docs/analytics.md`).
- The Cloudflare project is still named `cube` (see Next up).
- No lint step.

## Out of scope

Don't build or change these without asking Viktor:

- The displayed title ("Tadaroll"), the board's look and the rules of the roll (2×2 only, full scrambles, the goal).
- Deploy config (`wrangler.jsonc`), the Cloudflare project and domain, dependencies, and any backend, accounts or ads.
- The hint's two steps and their routines, and turning hints back on (`HINTS_ENABLED`, off since 2026-12-10).
- Anything milestone 2 removed (it lives in the tag `tadacube-3x3`).
