# Remove the 3×3

Status: done

Milestone 2 "Tadaroll", feature 5. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll" (the "Removed" and "No opening" bullets). Features 1–4 are built: the app
mounts only the Roll board (`App.vue`, `TopBar.vue`, `RollBoard.vue`, `RollCube.vue`, `useRoll.ts`, `src/roll/`), and
the 3×3 code sits unused. The last 3×3 version is the tag `tadacube-3x3`, so nothing deleted here is lost.

## Goal

Delete everything Tadaroll no longer uses: the 3×3 board and its controls, the drills, the Practice and drill sheets,
the method hint and step labels, `?debug`, the opening, the drill analytics events, their tests, the 3×3's words in
`src/text.ts`, and the `flatcube` dependency. Afterwards the repo holds only Tadaroll's code and tests, and the app
builds, tests and looks exactly as it does now.

## Non-goals

- No change to what the player sees or does: the screen after this feature is the screen before it.
- No rewrite of `docs/spec.md` or the README (feature 11), and nothing in `docs/archive/` or the other milestones'
  specs (history). The doc fixes this feature leaves for feature 11 are listed under "Docs left for feature 11".
- No analytics changes beyond deleting the 3×3's callers: `src/analytics.ts` is unchanged (see Design). Wiring the
  visit's turn count to rolls and Tadaroll's events are feature 10.
- No cleanup of the 3×3 player's `localStorage` (the `practice` key): see Design.
- No change to `package.json`'s `name` (feature 11), `wrangler.jsonc`, `index.html`, CI, or any other dependency.
- `src/components/BottomSheet.vue` stays (the help sheet, feature 7, is built on it).

## Behavior

1. `flatcube` is in neither `package.json` nor `package-lock.json`, no file under `src/` imports it, and no non-test file names it (the guard tests name it to check it is gone).
2. None of the 3×3's files exist (list in Design), `src/cube/` is gone, and nothing imports any of them.
3. Loading the app shows the Roll board at once, the same as now: no opening, nothing waiting on one. No source file
   reads `?debug` or mentions `debug`.
4. No source file sends a 3×3 event (`drill-start`, `drill-done`, `drill-quit`, `hint`, the 3×3's `scramble`).
   `track()`, the Umami loading (`startAnalytics`, still called from `main.ts`) and the visit (`createVisit`,
   `visit`, `visit-end` with its turn and time buckets) stay as they are.
5. `src/text.ts` holds only Tadaroll's words (`TITLE`, `BOARD_LABEL`) and imports nothing.
6. `npm run build` and `npm test` pass; `npm ci` installs from the updated lockfile.
7. A 3×3 player's saved `practice` key in `localStorage` is left where it is, untouched and unread.

## Design

### Delete

All `git rm`:

| What | Files |
| --- | --- |
| The drills and the method hint | `src/cube/` (all of it: `drills`, `lily`, `cross`, `corners`, `middle`, `yellow`, `edges`, `lastCorners`, `base`, `method`, each with its `.test.ts`) |
| The 3×3 board and progress | `src/board.ts` (the `flatcube` board; `?debug` lived in the engine's `CubeBoard`, so it goes with it), `src/storage.ts` (drill levels only) |
| The opening | `src/opening.ts`, `src/opening.test.ts`, `src/openingSkip.ts`, `src/openingSkip.test.ts`, `src/composables/useOpening.ts`, `src/composables/useOpening.test.ts`, `src/components/CubeOpening.vue` |
| 3×3 app state | `src/composables/useMethod.ts`, `usePlayer.ts` (turns, undo, the `scramble` event), `usePractice.ts` (the drill events), `useSheets.ts` (its sheet names are the 3×3's only; feature 7 makes what it needs) |
| 3×3 controls and sheets | `src/components/DrillDoneSheet.vue`, `DrillIntroSheet.vue`, `HintButton.vue`, `MoveBadge.vue`, `PracticeSheet.vue`, `StartOverSheet.vue`, `UndoButton.vue` |
| The engine's boundary test | `src/boundaries.test.ts`: every check in it is about `flatcube` or the long-gone `?unfold` demo page. `src/removed.test.ts` takes over the "nothing imports flatcube" guard. |

### Change

- **`src/text.ts`**: delete everything but `TITLE` and `BOARD_LABEL` (with their doc comments): the imports,
  `plural`, `COUNTS`, `FULL_SCRAMBLE`, `SHAPES`, `PAIRS`, `PLACED`, `levelName`, `TITLES`, `drillTitle`, `doneTitle`,
  `stageLabel`, `capital`, and the "the 3×3 wording above goes…" comment. Add a one-line file comment instead if it
  helps ("The player-facing words, in one place.").
- **`src/analytics.ts`**: no code change. Its drill and scramble events lived in `usePractice` and `usePlayer`, which go.
  What stays and who uses it: `track` (feature 10), `turnsBucket`/`timeBucket` (`visit-end`), `createVisit`/`visit`
  (`startAnalytics`'s `visibilitychange` listener), `startAnalytics` (`main.ts`). `visit.turn()` has no caller until
  feature 10 wires it to rolls, so `visit-end` reports `turns: '0'` meanwhile, as already since feature 4.
- **`src/analytics.test.ts`**: already rewritten (by this spec) to keep the bucket, `track` and visit tests and drop
  the board mock, the drill events and the player tests. Don't edit it.
- **`src/text.test.ts`**: already rewritten (by this spec). Don't edit it.
- **`tsconfig.app.json`**: the `exclude` list names only deleted files; remove the `exclude` key and the comment
  above it.
- **`src/style.css`**: delete the move-chip rule (`.mv`, `.mv.on` and the `/* a move in a chip: R′ */` comment) and
  drop "move chips" from the top comment. Keep the rest (buttons and sheet text are for features 6–8). Leave `.chips`
  and `.actions`.
- **`package.json` / `package-lock.json`**: run `npm uninstall flatcube`. It removes the `dependencies` entry and, in
  the lockfile, the root `packages[""].dependencies.flatcube` and the `node_modules/flatcube` entry. Then check:
  - `grep -c flatcube package.json package-lock.json` prints `0` for both;
  - `git diff package-lock.json` removes only those flatcube lines (npm may also reorder nothing else; if it rewrites
    unrelated entries, e.g. `git+ssh` URLs, `resolved` hosts or the lockfile version, undo it with
    `git checkout package-lock.json package.json` and remove the two entries by hand instead);
  - `npm ci` succeeds.
- **`CLAUDE.md`**: agents read it before every remaining feature, so it must not send them to deleted files. Make
  only these edits: in "Stack and layout", replace the `src/cube/`, `src/composables/`, `src/board.ts…`,
  `src/opening.ts…` and `flatcube` bullets with Tadaroll's layout:
  - `src/roll/`: the Roll puzzle, pure (no Vue), each with a `.test.ts`: `model.ts` (board, rolls, scrambles),
    `hints.ts` (the hint planner), `save.ts` (the saved game), `geometry.ts` (where cubes sit, the slide), `drag.ts`.
  - `src/composables/useRoll.ts`: the game on screen, shared.
  - `src/components/`: UI (`TopBar`, `RollBoard`, `RollCube`); sheets are built on `BottomSheet.vue`.
  - `src/text.ts`, `src/analytics.ts`: player-facing wording, Umami events.

  In "Commands": the install line becomes plain `npm install`, and the run line drops "; add `?debug` to label
  stickers". Change nothing else in it (its first line still says Tadacube and the 3×3; that is feature 11).
- **`docs/log.md`**: one line at the top (date, what changed, "PR to follow").
- **Feature status**: set feature 5's `Status:` in `README.md` to `built` when done, and this spec's too.

### Saved data

The 3×3 kept its drill levels under the `practice` key. Tadaroll never reads it (the saved game is `tadaroll`, and
`readSaved` ignores other keys), and it is a few dozen bytes. Clearing it would mean shipping 3×3-aware code to
delete 3×3 data, and would lose a returning player's levels if the 3×3 ever came back from the tag. So: no cleanup.

### Docs left for feature 11

These now point at deleted files or describe the 3×3 as current; feature 11 fixes them:
- `README.md`: "The engine" section (all of it, including `npm update flatcube`, `npm link ../flatcube` and the
  `src/boundaries.test.ts` sentence) goes, since there is no engine; the `?debug` paragraph and the board/notation
  tables after it go; the Code layout table and the `npm test` comment ("drills, app state and the engine boundary")
  are rewritten for `src/roll/`.
- `docs/spec.md`: the opening, drills, `?debug`, `localStorage` drill levels, test list, and the out-of-scope line
  "The engine (`flatcube`)… Don't change it here".
- `docs/analytics.md`: describes the drill events, `usePractice`, `usePlayer` and the `scramble` from the top bar;
  feature 10 rewrites or supersedes it for Tadaroll's events.
- `CLAUDE.md`: the opening paragraph (Tadacube, the beginner method) — the layout bullets are fixed here.
- `docs/plan.md` milestone 1 and `docs/milestones/01-opening/`: history; leave as is.

## Test plan

- **`src/removed.test.ts`** (new; reads files through Vite's `?raw` and `import.meta.glob`, so it needs no node types
  and no `tsconfig` exclusion):
  - `package.json` has no `flatcube` in any dependency list and still has `vue`; the lockfile has no root dependency,
    no `node_modules/flatcube` entry and no mention of `flatcube`;
  - no `.ts`/`.vue` file under `src/` imports `flatcube`, and no non-test one names it;
  - every file in the Delete table is gone, `src/cube/` is empty, and nothing imports any of them;
  - Tadaroll's own files and `BottomSheet.vue` are still there;
  - `tsconfig.app.json` names no deleted test;
  - no source mentions the opening (`CubeOpening`, `useOpening`, `openingSkip`, `OPENING`, an `…/opening` import),
    `main.ts` neither, and `App.vue` mounts `RollBoard`;
  - no source mentions `debug`;
  - no source sends `drill-start`, `drill-done`, `drill-quit` or `hint`; `analytics.ts` still exports `track`,
    `startAnalytics` and `visit`, and `main.ts` calls `startAnalytics()`.
- **`src/text.test.ts`** (rewritten): `TITLE` and `BOARD_LABEL` hold their words; none of the 3×3 exports or words
  are left; `text.ts` imports nothing.
- **`src/analytics.test.ts`** (rewritten): buckets, `track` (sends; drops on missing or throwing Umami), and the visit's
  running totals; no 3×3 modules loaded.
- Unchanged and still passing: `App.test.ts` (the board from the save, no opening or 3×3 markup), `TopBar.test.ts`,
  `RollBoard.test.ts`, `useRoll.test.ts`, `src/roll/*.test.ts`.
- The `.mv` style removal is checked by grep (Vitest returns CSS `?raw` as empty, so a test can't see it).

## Acceptance criteria

- [ ] `npm test` passes, with `src/removed.test.ts`, `src/text.test.ts` and `src/analytics.test.ts` unchanged.
- [ ] `npm run build` passes.
- [ ] `grep -rn flatcube package.json package-lock.json src --exclude="*.test.ts"` prints nothing (the guard tests name it on purpose); `git diff package-lock.json` removes only
      the flatcube lines; `rm -rf node_modules && npm ci` succeeds.
- [ ] `grep -n '\.mv' src/style.css` prints nothing.
- [ ] `git status` shows only deletions plus the changes listed in Design (no new files besides those this spec
      added, no `dist/`).
- [ ] `npm run dev`, open http://localhost:5173 at 390px wide: "Tadaroll" and the Roll board show at once (no
      animation first), a drag rolls a row, a reload keeps it. http://localhost:5173/?debug looks exactly the same.
      The console shows no errors.
- [ ] `CLAUDE.md` names no deleted file and no `?debug`; `docs/log.md` has its line; feature 5 is `built` in
      `README.md` and here.
