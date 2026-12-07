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

**Proof of concept**: tried on the `unfold-poc` branch behind `?unfold`, then built into the app and removed; the code is `src/opening.ts` (timeline), `src/openingSkip.ts` (skip input), `src/composables/useOpening.ts` (state) and `src/components/CubeOpening.vue` (drawing). Features and decisions: `docs/milestones/01-opening/`.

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
