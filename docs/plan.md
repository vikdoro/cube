# Plan

The milestones still to build, in order. `docs/spec.md` says what the app does today; this file says what comes next.
Each milestone is broken into features in `docs/milestones/<MM>-<milestone>/README.md` (by `/milestone-features`) and
then built feature by feature (`/milestone-run`). Work before milestone 1 is in `docs/log.md`.

How ideas get here: an idea is tried first as a throwaway proof of concept on a branch, behind a test URL
(`?unfold`, say), and is not a milestone yet. Once the idea is settled, the decisions go in here as a milestone and the
proof of concept becomes reference material for it. Ideas not yet tried or not yet settled go in `docs/backlog.md`.

## 1. Opening

Status: done

The app opens with a short animation of a real-looking 3D cube opening up into the board, so a newcomer sees at once
that the flat board is a cube seen from inside, with the title typing itself in as it goes.

**Proof of concept**: tried on the `unfold-poc` branch behind `?unfold`, then built into the app and removed; the code is `src/opening.ts` (timeline), `src/openingSkip.ts` (skip input), `src/composables/useOpening.ts` (state) and `src/components/CubeOpening.vue` (drawing). Features and decisions: `docs/milestones/01-opening/`. The opening was removed by milestone 2 (Tadaroll); its code is in the tag `tadacube-3x3`.

What happens, about 6.4 s in full:
1. A solid cube (dark body, the board's colours, white on top, green in front) spins round, showing every side.
2. The camera rises until it looks straight down on the white face.
3. The lid swings open on its far edge, past flat, and leans back.
4. The camera drops in to just above the rim while the focal length keeps pace (a dolly zoom), so the cube keeps its
   size on screen and the walls fan out into the board's rings.
5. A short morph (0.8 s) lands each sticker on the board's exact shape and fades in the dark plates; then the real,
   live board takes over with no jump.

Decided (Viktor, 2026-12-07):
- **Title**: shows "cube" (lower case) from the start, already in its final place, with the space "Tada" will take
  held empty to its left. "Ta" appears in that space as the last stage starts (the morph, where the dark plates draw
  in) and "da" 400 ms later, both before the handover, so it ends as "Tadacube". Letters fade in in place; nothing
  moves, and "cube" never changes. (Changed 2026-12-07, Viktor: there is no capital C; the C used to drop to lower
  case as the T arrived.) (Changed 2026-12-07, Viktor: letters used to type in one by one, "Ta" as
  the lid swung open, each opening a gap and pushing "Cube" along.) This changes how the displayed
  title appears (the spec's out-of-scope list asks first; this is that ask), not the title itself.
- **First visit**: the full opening. A tap anywhere skips to the end (the board and "Tadacube" at once).
- **Later visits**: the full opening too, every load; nothing is remembered. (Changed 2026-12-07, Viktor: "always
  display full animation"; the short version of about 1.5 s on later visits, chosen by a "seen" flag in
  `localStorage`, didn't work visually and was removed. An option to turn the opening off is in the backlog.)
- **Not replayed**: starting over from the logo, starting a drill, or any other time in the same visit.
- **Reduced motion**: no opening; the board and "Tadacube" show at once.
- **Input**: the board, keyboard and buttons ignore input until the opening ends or is skipped.
- **Analytics**: none of its own for now (a skip event is a backlog idea).
- The opening shows the cube's current state, which at load is solved.

## 2. Tadaroll

Status: done

Tadacube becomes Tadaroll: the 3×3 cube and its drills go, and the app is one small puzzle, a 2×2 board of cubes
where dragging a row or column rolls every cube in it one place over. The goal is to get every cube white side up,
in the same position as the goal cube. The last 3×3 version is tagged `tadacube-3x3` (pushed 2026-12-09) and is not
kept anywhere else.

**Proof of concept**: `prototypes/roll/index.html` (vanilla, single file; open it directly or serve `prototypes/`). It
is the reference for the look, the feel and the rules; the data model is described in its top comment. It was
picked from eight flat puzzles in `prototypes/flat-puzzles/`.

What the player sees:
1. The title "Tadaroll" top left and a thin blue ? top right (drawn as a line with round ends, its right edge
   lined up with the screen edge the way the title's left edge is). Nothing else on screen but the board.
2. The board: four cubes, seen from above with their four sides folded out (the bevel look), centred vertically,
   96% of the width. A drag on a row or column rolls it one place each time the finger has gone a cube further, and
   back if it comes back; the cube that leaves one edge slides in from the other.
3. Once the board is solved: a Scramble button (a small blue pill, shuffle icon and the word) under the board.
4. The ? opens a bottom sheet: "How to play", the goal cube, "Drag a row or column to roll it. Get every cube like
   this one." and a Hints switch ("Shows each roll, one routine at a time"). Turning Hints on closes the sheet.
5. With Hints on: an arrow on the row or column to roll next and a frame round the cubes the current routine
   changes, a Next button that makes that roll, and under it the hint's progress (stage dots, the routine's name,
   one box per roll). Rolling by hand follows the hint; a wrong roll mid-routine adds the roll that takes it back.

Decided (Viktor, 2026-12-09):
- **Name**: Tadaroll, in the title, the page title and the package. (The spec's out-of-scope list asks first before
  the displayed title changes; this is that ask.) The Cloudflare project and domain stay as they are for now
  (Viktor, 2026-12-09: "we take care of the change later").
- **2×2 only**, always a full random scramble. The first load opens on a fixed full scramble that needs both kinds
  of spin. No 3×3, no levels, no move counter, no Undo button (⌘Z / Ctrl+Z still steps back).
- **Hints**: two steps. Step 1 gets every white on top in as few rolls as possible (choosing, among the nearest
  white-up positions, the one that leaves the least spinning). Step 2 turns the cubes with two kinds of routine that
  keep white on top: a half spin of one cube (6 rolls) and quarter spins of two cubes in a row or column (5 rolls),
  the cheapest series of them by roll count. A new scramble comes planned while Hints is on.
- **No opening**: the 3×3 unfolding is removed with its code; the board shows at once. A new opening for Roll may
  come later (backlog).
- **Saved locally**: the game in progress (where each cube is and its way up, the rolls since the scramble) and
  the Hints setting are kept in `localStorage`, so a reload carries on where it was.
- **Keyboard**: a selected cube shown with an outline; arrow keys move the selection, Shift+arrow rolls its row
  (left, right) or column (up, down). ⌘Z / Ctrl+Z steps back, N makes the next hinted roll, Enter scrambles once
  solved, ? opens the sheet, Esc closes it. (The exact keys can change when the feature is specced.)
- **Analytics** (Umami as now): `solved` (with the number of rolls as a bucket and whether hints were on),
  `scramble`, and `hints` (on or off). The 3×3 drill events go. Visit time stays.
- **Removed**: the 3×3 board and its controls, the drills and Practice sheet, the method hint and step labels,
  `?debug`, the opening, and the `flatcube` dependency. Tests for them go too.
- **Look**: dark only, as now; the board's colours and the system font from the prototype.
- **No dimming** (2026-12-09): while a routine runs, only the frame marks the cubes it changes; the prototype's
  dimming of the others is left out.

Features: `docs/milestones/02-tadaroll/README.md`.

## 3. Menu and plainer hints

Status: done

The ? and its bottom sheet go. A two-line menu button takes their place, and its menu takes over the whole view
under the title. The hint's progress loses its box per roll.

**Proof of concept**: `prototypes/roll/index.html`, updated for this milestone (2026-12-09). It is the reference for
the menu's look and motion and for the progress. Its dimming of the cubes a routine leaves alone is still not wanted
(milestone 2's decision stands).

What the player sees:
1. The title "Tadaroll" top left, which can't be selected, and two thin blue lines top right (their right end lined
   up with the screen edge the way the title's left edge is).
2. A tap on the lines: the menu covers everything under the title, and the lines turn into a ✕ in the same spot.
   The title stays. The menu holds, centred: the goal cube (large), "Drag a row or column to roll it. Get every
   cube like this one." on two lines, and the Hints switch ("Shows each roll, one routine at a time").
3. The ✕ closes the menu and turns back into the two lines. Turning Hints on closes it a moment later, so the first
   roll shows; turning Hints off leaves it open.
4. With Hints on, under Next: a dot per stage, all the same size (the current one blue, finished ones a dimmer
   blue, later ones grey), and the stage's name. No box per roll.

Decided (Viktor, 2026-12-09):
- **Menu takes over**, chosen over a dropdown card, a floating button, a handle along the bottom (plain, or carrying
  a ?), the goal cube as the button, a light bulb, and a "more" circle, all tried in the prototype.
- **Closing**: the ✕ (the same button) and Esc. There is no tap outside and no pull down, since nothing shows
  behind it.
- **Esc opens the menu too** (Viktor: "use a key control that's industry standard"; Esc is the usual menu key in
  games). The `?` key goes with the icon. The other keys do nothing while the menu is open, as with the sheet.
- **For keyboard and screen reader**: the button says whether the menu is open and is named for what a press does;
  focus goes into the menu when it opens and back to the button when it closes; what is behind it can't be reached.
  The native `<dialog>` the sheet used is the first choice if it fits (the means is settled when specced).
- **No box per roll** (Viktor: "no need to show the chips with the arrows"), and **dots of one size**. A roll off
  the plan mid-routine still adds the roll that takes it back; it shows as the arrow on the board only, as the
  orange box went with the others.
- **Finished stages keep the dimmer blue** (Viktor: "your call"), so the dots still show how far along the hint is.
- **Removed**: the ?, the help sheet, the bottom sheet with its pull down, the `?` key, the per-roll boxes.
- **Short screens**: the progress is about 50px shorter. The tightening under 700px (added 2026-12-09) and the
  iPhone SE limit in the spec are measured again at 390×667 and 390×553, and go if they are no longer needed.
- **Unchanged**: the board, the rolls, the hint's two steps and routines, Scramble, Next, the saved game (the menu
  being open isn't saved), the other keys, and the analytics events (`hints` is sent from the menu's switch).
- **Reduced motion**: the menu and the ✕ change at once, with no fade or turn.

Settled in the build (2026-12-10):
- **The menu is a plain region, not a `<dialog>`**: the button that opens it is also its ✕ and sits in the bar, and a
  modal `<dialog>` would make that button inert too. The stage behind is made `inert` instead (no touch, keyboard or
  screen reader), and the menu lives in `TopBar.vue` with the bar.
- **Focus** goes to the Hints switch when the menu opens, and back to the button when it closes.
- **Motion**: opening fades (at once with reduced motion); closing is instant.
- **Short screens**: the tightening was kept, but only up to 640px tall, with the row under the board 56px: at
  390×553 the stage name is cut off without it, and 390×667 fits without it. Below about 535px the name is still cut
  off, by about 18px at 500px (a known limit in `docs/spec.md`).

Changed after the milestone (2026-12-10, Viktor, [PR #20](https://github.com/vikdoro/cube/pull/20)): the two lines
and the menu that took over the view became a handle near the bottom edge (two bars and a ?) that opens the menu as a
sheet from the bottom (`GameMenu.vue`), and the title became 24px with a small solved cube before it as a logo, both
from the prototype's "Logo cube" variant. The tightening applies up to 700px tall again; under about 636px the handle
overlaps the hint's progress, an accepted limit in `docs/spec.md`.

Features: `docs/milestones/03-menu-and-plainer-hints/README.md`.
