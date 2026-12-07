# Milestone 1: Opening

The plan is `docs/plan.md`, section "1. Opening". The proof of concept was `src/demo/` (`?unfold`), on this
branch; each feature took from it what it needed, and feature 6 removed it.

## 1. Opening timeline

Status: done

A pure module (no Vue) gives every frame of the opening and when each letter of "Tada" types in, built from the proof
of concept's `unfold.ts`. (Changed 2026-12-07, Viktor: one version only; the short one is gone, see feature 4.)

Done when:
- It ends on the board exactly: every sticker on its `placements()` shape, the plates fully in, the cube's body gone
  (tested for a solved and a scrambled state, and a view other than the identity).
- It shows "Ta" as the morph starts (the plates fading in) and "da" 400 ms later, before the end. (Changed
  2026-12-07, Viktor: "Ta" used to type in as the lid opened, letter by letter.)
- No sticker is folded flat at any sampled frame.

Depends on: none.

## 2. Opening plays on load

Status: done

The app plays the full opening over the board when it loads, then the live board takes over with no jump, and the
board, keyboard and top bar buttons ignore input until it ends.

Done when:
- Loading the app shows the opening, then the live board in the same place, in the same state.
- A drag, a tap or a key press during the opening does nothing; the same input right after it works.
- It plays once per page load, not again on start over or when a drill starts.

Depends on: 1.

## 3. Title types in

Status: done

The top bar's title shows "cube" during the opening in its final place, with the space for "Tada" held empty to its
left, then "Ta" and, 400 ms later, "da" appear in place during the last stage, ending as the usual "Tadacube" logo.
(Changed 2026-12-07, Viktor: "cube" no longer moves or changes; letters used to type in one by one, each pushing
"Cube" along, and the C used to drop to lower case as the T arrived.)

Done when:
- During the full opening the title reads "cube", then "Tacube" as the morph starts and "Tadacube" 400 ms later;
  "cube" is lower case throughout and never moves or changes.
- After the opening the title is the normal logo button, working as before, with no shift at the handover.
- The heading's accessible name is "Tadacube" throughout.

Depends on: 1, 2.

## 4. Full opening on every load

Status: done

Every load plays the full opening and nothing about it is remembered; with reduced motion there is no opening at all.
(Changed 2026-12-07, Viktor: "always display full animation"; this was "Short opening after the first visit", with a
1.5 s short version on later visits chosen by a "seen" flag in `localStorage`. Both are removed; the spec keeps its
file name, `04-short-opening.md`.)

Done when:
- Every load plays the full opening from "cube" (changed 2026-12-07: was "Cube"), including one with an old `opening` key stored, which is ignored.
- The opening never reads or writes `localStorage`; the short version and the seen flag are gone from the code.
- With `prefers-reduced-motion: reduce` the board and "Tadacube" show at once and input works straight away.

Depends on: 2, 3.

## 5. Tap to skip

Status: done

A tap or click anywhere, or any key, during the opening skips to its end: the live board and "Tadacube" at once.

Done when:
- A tap during the opening shows the final board and title within a frame, and that tap doesn't turn or roll the
  cube.
- After a skip the board takes input normally.
- The next load plays the full opening again. (Changed 2026-12-07: a skipped first visit used to count as seen.)

Depends on: 2, 3, 4.

## 6. Remove the test page

Status: done

The proof of concept and its `?unfold` route go, and the docs describe the opening as a current feature.

Done when:
- `src/demo/` is gone, `src/main.ts` mounts only the app, and `?unfold` just opens the app.
- `docs/spec.md` lists the opening under current features (and the test count is updated); `docs/plan.md` marks
  milestone 1 done; `docs/log.md` has its line.
- `npm run build` and `npm test` pass.

Depends on: 1–5.

## Decisions

Viktor, 2026-12-07, answering the questions on this list:
- Practice and Scramble show from the start and ignore taps until the opening ends. (Changed 2026-12-07, Viktor:
  they stay hidden, keeping their place, until the opening ends or is skipped; see feature 2.)
- The opening is a component over the board in `App.vue`, with a small shared state the top bar reads for the title;
  the pure timeline goes in `src/opening.ts`, next to `board.ts`.
- The short version is about 1.5 s: the title starts on "Tacube" and "da" types in before the board lands.
  (Changed 2026-12-07, Viktor: no short version; every load plays the full opening. See feature 4.)
- Any key skips the opening, arrows and turn keys included; the key does nothing else.
- The first visit counts as seen only once the opening ends or is skipped; leaving halfway means the full one next time.
  (Changed 2026-12-07, Viktor: nothing is remembered; every load plays the full opening.)
