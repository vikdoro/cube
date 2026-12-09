# Milestone 3: Menu and plainer hints

The plan is `docs/plan.md`, section "3. Menu and plainer hints". The reference is the prototype
`prototypes/roll/index.html`: its menu button, the menu that takes over the view, and the hint's progress are what
these features port. Its dimming of the cubes a routine leaves alone is not wanted.

The order keeps the app building and usable at every step: the progress changes on its own, the menu then takes over
from the ? and its sheet, the keyboard follows, and the sheet is deleted once nothing opens it.

## 1. Plainer hint progress

Status: todo

Under Next, the hint's progress is a dot per stage, all the same size (the current one blue, finished ones a dimmer
blue, later ones grey), and the stage's name; the box per roll goes, with its words and arrows.

Done when:
- With Hints on there are dots and a stage name under Next and no boxes, and every dot is the same size at each stage.
- Pressing Next until it goes still ends on the solved board; a roll off the plan mid-routine still shows the arrow
  that takes it back.
- Nothing is left in the code for the boxes (their text, their arrows, their part of the progress).

Depends on: none.

## 2. Menu button and menu

Status: todo

Two thin blue lines top right replace the ?; a tap makes the menu cover everything under the title (the goal cube,
the two-line how-to text, the Hints switch) while the lines turn into a ✕ in the same spot, which closes it. The
title can't be selected.

Done when:
- The lines open the menu and the ✕ closes it; the board can't be rolled, or reached by keyboard or screen reader,
  while it is open, and focus returns to the button when it closes.
- The Hints switch shows the saved setting; on closes the menu a moment later with the first roll showing, off
  leaves it open; the setting survives a reload and the `hints` event is sent as before.
- The ? is gone from the bar, and with reduced motion the menu and the ✕ change at once.

Depends on: none.

## 3. Esc for the menu

Status: todo

Esc opens the menu and closes it; the `?` key no longer does anything, and the other keys (arrows, Shift+arrow,
⌘Z / Ctrl+Z, N, Enter) do nothing while the menu is open.

Done when:
- Esc opens the menu from the board and closes it again, and holding it down doesn't flicker it.
- `?` does nothing; none of the other keys roll, step back, make the next roll or scramble while the menu is open.

Depends on: 2.

## 4. Remove the sheet

Status: todo

Delete what the menu replaced: the help sheet, the bottom sheet with its pull down, their tests and the words only
they used.

Done when:
- `HelpSheet.vue` and `BottomSheet.vue` are gone and nothing imports them.
- `npm run build` and `npm test` pass, and the app looks and behaves as it did after feature 3.

Depends on: 2, 3.

## 5. Short screens again

Status: todo

Measure the screen with Hints on, and the open menu, at 390×667 and 390×553 (an iPhone SE in Safari), and drop the
tightening under 700px if the shorter progress fits without it.

Done when:
- At both sizes, with Hints on, the dots and the stage name show in full and nothing scrolls; the open menu shows the
  goal cube, the text and the switch in full.
- The tightening under 700px is either gone (it fits without) or kept with the reason written next to it.

Depends on: 1, 2.

## 6. Docs

Status: todo

`docs/spec.md`, the README and `CLAUDE.md` describe the app as it now is: the menu instead of the ? and the sheet,
Esc instead of `?`, the progress without boxes, and the short-screen limit removed if feature 5 removed its cause.

Done when:
- `docs/spec.md` names no ?, help sheet or box per roll as current, and its keys and limits match the app.
- The README's hints and keyboard lines, and `CLAUDE.md`'s list of components, match the code.
- Milestone 3 is marked done in `docs/plan.md`.

Depends on: 1–5.

## Decisions

Proposed with this list on 2026-12-09; Viktor started the run without changing them:
- The menu stays closed on a first visit, as the sheet did.
- For a screen reader the button is "Menu" while the menu is closed and "Close menu" while it is open.
- If feature 5 finds the screen fits without the tightening under 700px, the tightening goes, and the iPhone SE
  limit goes from the spec with it.
- `docs/spec.md`, the README and `docs/log.md` are updated once, in feature 6; features 1–5 leave them alone.
