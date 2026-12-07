# Spec

## Purpose

Tadacube is an interactive 3×3 cube on a flat board (one face in the middle, the four sides fanned around it, the far face open above like a lid). It teaches the beginner method with short practice drills where every puzzle ends in a finished step. It is a public app. The main goal is teaching people to solve the cube; it is also a board for freestyle cubing.

## Current features

- Drag a sticker to turn its row or ring; tap a side to roll the cube so that side is in the middle.
- Keyboard controls by board position (S middle, W far side, X near side, A/D sides; arrows roll; Cmd/Ctrl+Z undoes).
- An opening on load: a solid cube spins, its lid opens and it unfolds into the board; the title shows lower-case "cube" in its final place, and "Ta", then "da", appear in front of it as the board lands (changed 2026-12-07: letters used to type in one by one, pushing "Cube" along, and the C dropped to lower case as the T arrived). The full opening (about 6 s) plays on every load (changed 2026-12-07: there was a short one, about 1.5 s, after the first visit); a tap, click or key skips it, and with reduced motion there is none. The board and buttons wait until it ends.
- Undo button after each move, hint button during a drill, move name shown above the board, start-over confirm on the logo.
- Hint outside a drill too: from any position it leads back to the furthest step of the method still standing, then on through the steps, also after turns off the plan, until the cube is solved. The last step puts the yellow corners in place, then twists them; while they are twisted the first two layers look broken, and the hint recognises that as part of the step.
- Any colour first in free play: the hint and labels follow white until another colour gets past white's best step ("✓ Blue cross", "✓ Green edges"), then keep to that colour. Drills are always white first.
- A short label above the board when a step is reached ("✓ White cross", "✓ Yellow corners in place", "✓ Solved"). It fades on its own, gives way to a move being made, and isn't repeated when a routine takes a step apart and puts it back. In a drill it doesn't show for the drill's own goal, nor in the undo drill.
- Nine drills in the Practice sheet, each with levels, an intro sheet shown once, and a done sheet:
  - Undo the scramble (1–5 turns)
  - Make the white lily (1–4 petals missing, or full scramble)
  - Make the white cross (1–5 petals, or full scramble)
  - Put in the white corners (1–5, or full scramble)
  - Put in the middle layer (1–5, or full scramble)
  - Make the yellow cross (from a line, an L, a dot, or any shape)
  - Put the yellow edges in place (from a pair side by side, a pair across, or any order)
  - Put the yellow corners in place (from one in place, none, or either)
  - Twist the yellow corners (2, 3 or 4 twisted), which ends with the solved cube
- Last level per drill and "intro seen" flags are remembered in `localStorage` (changed 2026-12-07: whether the opening has been seen no longer is).
- Dark theme only, whatever the device's light or dark setting.
- `?debug` labels every sticker with the place it starts on.
- Anonymous usage analytics (Umami, cookieless): drill start, done and quit, hints, scrambles, and the turns and visible time per visit as buckets. Only in a production build with `VITE_UMAMI_WEBSITE_ID` set; see `docs/analytics.md`.
- Unit tests for the opening, the drills, the method's hint and labels, the last corners, building from any colour, text, analytics and the engine boundary (17 files, 155 tests, all pass).

## Next up

Milestones to build are in `docs/plan.md`. The smaller tasks below were
confirmed by Viktor 2026-11-21 (the repo has no TODO comments or issues; these came from the method and the README).

1. Chain the drills into one guided course, as parked on the `learning-full` branch
2. Show progress across drills, e.g. which levels were completed
3. Add a lint step

## Known bugs and limits

- Outside a drill, "✓ Yellow corners in place" shows one turn early, after the seventh of the eight placing turns: by then the cube also looks like one turn into twisting from the corners in place. The hint isn't fooled, since it finishes a placing go begun first.
- Progress is per browser (`localStorage`); no accounts, no sync.
- No lint step.
- Stale docs at the repo root: `engine-handoff.md` and `engine-spec.md` describe an engine workspace (`packages/engine`) that was since moved to its own repo.

## Out of scope

Don't build or change these without asking Viktor:

- The engine (`flatcube`): it lives in vikdoro/flatcube. Don't change it here or update the locked version.
- The `learning-full` branch and the guided course: parked on purpose.
- The displayed title ("Tadacube"; it was renamed to "Tadacuber" and reverted), the board's layout and move naming. The
  title typing itself in during the opening (milestone 1 in `docs/plan.md`) is approved and built.
- Deploy config (`wrangler.jsonc`), dependencies, and any backend, accounts or ads.
