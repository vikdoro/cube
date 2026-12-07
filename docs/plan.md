# Plan

The milestones still to build, in order. `docs/spec.md` says what the app does today; this file says what comes next.
Each milestone is broken into features in `docs/milestones/<MM>-<milestone>/README.md` (by `/milestone-features`) and
then built feature by feature (`/milestone-run`). Work before milestone 1 is in `docs/log.md`.

How ideas get here: an idea is tried first as a throwaway proof of concept on a branch, behind a test URL
(`?unfold`, say), and is not a milestone yet. Once the idea is settled, the decisions go in here as a milestone and the
proof of concept becomes reference material for it. Ideas not yet tried or not yet settled go in `docs/backlog.md`.

## 1. Opening

Status: planned

The app opens with a short animation of a real-looking 3D cube opening up into the board, so a newcomer sees at once
that the flat board is a cube seen from inside, with the title typing itself in as it goes.

**Proof of concept**: `src/demo/` on the `unfold-poc` branch (not merged), run with `npm run dev` and
`http://localhost:5173/?unfold`. `unfold.ts` holds the geometry and timeline (pure, no Vue), `UnfoldDemo.vue` the page,
`unfold.test.ts` the tests. It is close to final in look and timing; the milestone turns it into part of the app and
then removes the test page.

What happens, about 6.4 s in full:
1. A solid cube (dark body, the board's colours, white on top, green in front) spins round, showing every side.
2. The camera rises until it looks straight down on the white face.
3. The lid swings open on its far edge, past flat, and leans back.
4. The camera drops in to just above the rim while the focal length keeps pace (a dolly zoom), so the cube keeps its
   size on screen and the walls fan out into the board's rings.
5. A short morph (0.8 s) lands each sticker on the board's exact shape and fades in the dark plates; then the real,
   live board takes over with no jump.

Decided (Viktor, 2026-12-07):
- **Title**: shows "Cube" while it is a closed cube. "Tada" types in front of it in two beats, "Ta" as the lid swings
  open and "da" as the board lands, the last "a" just before the handover; the C drops to lower case as the T arrives,
  so it ends as "Tadacube". Each letter opens a gap and drops in, pushing the word along. This changes how the displayed
  title appears (the spec's out-of-scope list asks first; this is that ask), not the title itself.
- **First visit**: the full opening. A tap anywhere skips to the end (the board and "Tadacube" at once).
- **Later visits**: a short version of about 1.5 s, the drop into the box and the morph, with "da" typing in. Whether
  the first visit has been seen is remembered in `localStorage`, like the drills' "intro seen" flags.
- **Not replayed**: starting over from the logo, starting a drill, or any other time in the same visit.
- **Reduced motion**: no opening; the board and "Tadacube" show at once.
- **Input**: the board, keyboard and buttons ignore input until the opening ends or is skipped.
- **Analytics**: none of its own for now (a skip event is a backlog idea).
- The opening shows the cube's current state, which at load is solved.

Open for `/milestone-features`:
- Where the opening lives: a component of its own over the board (as in the proof of concept) or inside `TopBar` and
  `App.vue`; and whether `unfold.ts` moves to `src/` as is.
- Exact beats for the short version.
- Whether the Practice and Scramble buttons fade in with the handover or are there from the start.
