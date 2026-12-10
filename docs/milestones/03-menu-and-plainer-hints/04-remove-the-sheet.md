# Remove the sheet

Status: done

Milestone 3 "Menu and plainer hints", feature 4. The feature list and its decisions are in `README.md` next to this
file; the plan is `docs/plan.md`, section "3. Menu and plainer hints" (the "Removed" bullet). Features 1–3 are built:
the menu lives in `src/components/TopBar.vue`, Esc opens and closes it, and nothing opens the help sheet any more.

## Goal

Delete what the menu replaced and nothing uses: the help sheet, the bottom sheet it was built on (with its pull down),
their tests, the words only they used, the styles only they used, and the source comments that still speak of a sheet.
The app looks and behaves exactly as after feature 3.

## Non-goals

- No change to what the player sees or does, and no change to `TopBar.vue`, `App.vue`, the keys, the save or analytics.
- No rewording of `docs/spec.md`, the README or `CLAUDE.md` (feature 6), and no line in `docs/log.md` (feature 6, per
  the milestone's decisions). The only doc edits are the three under "Docs" below, which keep `src/docs.test.ts` and
  `src/removed.test.ts` true.
- No edits to milestone-2 specs, `docs/archive/`, or other tests than those listed under "Test plan".
- The unused `.btn`, `.chips` and `.actions` rules in `src/style.css` are left from the 3×3, not the sheet: they stay
  (out of this feature's scope).

## Behavior

1. `src/components/HelpSheet.vue`, `HelpSheet.test.ts`, `BottomSheet.vue` and `BottomSheet.test.ts` don't exist, and
   no file imports them.
2. No non-test source under `src/` names `HelpSheet`, `BottomSheet`, `showModal` or `::backdrop` (spec paths such as
   `07-help-sheet.md` don't count: they are history). Since 2026-12-10 the menu is a sheet again, with a pull down
   (`GameMenu.vue`, feature 2), so the words "sheet" and "pull down" are allowed in sources; the two files stay gone.
3. `src/text.ts` no longer exports `HELP_LABEL`, `HELP_TITLE`, `HELP_TEXT` or `CLOSE`, and says nothing about help or a
   sheet. Everything else in it stays.
4. `src/style.css` has no sheet rule and no "sheet" in its comments.
5. The README's code layout and `CLAUDE.md` name neither file; `docs/spec.md` counts the test files there are.
6. `npm run build` and `npm test` pass. The screen, the menu, Esc, Hints and the board are as after feature 3.

## Design

### Delete (`git rm`)

| File | Why it goes |
| --- | --- |
| `src/components/HelpSheet.vue` | The help sheet; the menu in `TopBar.vue` replaced it and nothing mounts it (`App.vue` mounts only `TopBar`). |
| `src/components/HelpSheet.test.ts` | Its test. |
| `src/components/BottomSheet.vue` | The sheet with its pull down, backdrop and ✕; only `HelpSheet.vue` used it. Its scoped styles (`.sheet`, `.grab`, `.head`, `.close`, its `fade-in`/`sheet-in` keyframes) go with it. `TopBar.vue` has its own scoped `fade-in`, untouched. |
| `src/components/BottomSheet.test.ts` | Its test. |

### Change

- **`src/text.ts`**: delete these exports with their doc comments:
  - `HELP_LABEL` ("How to play and hints"): the ?'s label; the ? is gone, the button uses `MENU` / `CLOSE_MENU`.
  - `HELP_TITLE` ("How to play"): the sheet's title; the menu has no title.
  - `HELP_TEXT`: the sheet's one line; the menu shows the same words as `MENU_LINES` (two lines), which stays.
  - `CLOSE` ("Close"): the sheet's ✕; the menu's ✕ is `CLOSE_MENU`, which stays.

  Stays, each used by `TopBar.vue`: `TITLE`, `MENU`, `CLOSE_MENU`, `MENU_LINES`, `HINTS`, `HINTS_NOTE` (the switch moved
  from the sheet to the menu with these words). Also stays: `BOARD_LABEL`, `SCRAMBLE`, `NEXT_LABEL`, `STAGE_NAMES`,
  `hintStage` (the board and what hangs under it).
- **`src/style.css`**: delete the `/* text inside sheets */` comment and the `.sheet p` and `.sheet b` rules (the only
  element with `class="sheet"` was `BottomSheet`'s `<dialog>`). In the top comment, "buttons, sheet text." becomes
  "buttons." Nothing else changes.
- **`src/components/RollCube.vue`** comment: "the board and (later) the goal cube in the help sheet both draw it." →
  "the board and the goal cube in the menu both draw it."
- **Comments that stay**: `src/composables/useRoll.ts` cites `07-help-sheet.md` among its specs (where `setHints` was
  specced): a spec path, history, kept. `src/components/TopBar.vue` says "The menu is not a <dialog>", which is still
  true and why: kept. Test files that say what replaced the sheet (`TopBar.test.ts`, `keys.test.ts`,
  `useKeys.test.ts`, `docs.test.ts`) are history or guards: kept.

### Docs (only these lines)

- **`docs/spec.md`** line 17, `- Unit tests: 21 files, 342 tests (`npm test`).`: set both numbers to what the final
  `npm test` prints (expected 19 files, 358 tests). `src/docs.test.ts` pins the file count.
- **`README.md`**, the Code layout table: delete the row
  `| `src/components/BottomSheet.vue`, `HelpSheet.vue` | The sheet that slides up, and the help sheet built on it |`.
  The row above it ("The title and ?") and the hints/keyboard paragraphs are feature 6's.
- **`CLAUDE.md`** line 11: drop "; sheets are built on `BottomSheet.vue` (`HelpSheet`)", leaving
  `- `src/components/`: UI (`TopBar`, `RollBoard`, `RollCube`, `ScrambleButton`, `NextButton`, `HintProgress`).`
  Agents read it before features 5 and 6, so it must not send them to deleted files; `src/removed.test.ts` pins it.

### Status

When done, set this spec's `Status:` and feature 4's `Status:` in `README.md` (this folder) to `built`.

## Test plan

- **`src/removed.test.ts`** (extended by this spec; don't edit): a new `the sheet` block checks the four files are
  gone, nothing imports them, no source names `HelpSheet` / `BottomSheet` / `showModal` / `::backdrop` (spec paths
  stripped; until 2026-12-10 it also banned "sheet" and "pull down"), `style.css` has no sheet rule, `GameMenu.vue`
  (was `TopBar.vue`) and `RollCube.vue` stay with the switch's words, and neither README nor `CLAUDE.md` names
  `HelpSheet` or `BottomSheet`. The 3×3 block's "keep" list no longer names `BottomSheet.vue`.
- **`src/text.test.ts`** (changed): the "help sheet words" test keeps only `HINTS` and `HINTS_NOTE`; a new test checks
  `HELP_LABEL`, `HELP_TITLE`, `HELP_TEXT` and `CLOSE` are gone and `text.ts` says nothing of "How to play", help or a sheet.
- **`src/App.test.ts`** (changed): no longer imports `HELP_LABEL` / `HELP_TITLE`; it checks the same absences with the
  literal words, so it keeps passing.
- **Removed**: `src/components/HelpSheet.test.ts`, `src/components/BottomSheet.test.ts` (with their components).
- **`src/docs.test.ts`** (unchanged): its test-file count passes once `docs/spec.md` says 19.
- Unchanged and still passing: `TopBar.test.ts`, `useKeys.test.ts`, `keys.test.ts`, `style.test.ts`, the rest.

## Acceptance criteria

- [ ] `npm test` passes, with `src/removed.test.ts`, `src/text.test.ts` and `src/App.test.ts` as this spec left them.
- [ ] `npm run build` passes.
- [ ] `grep -rnE 'HelpSheet|BottomSheet|HELP_|\bCLOSE\b' src --include=*.ts --include=*.vue | grep -v '\.test\.ts'`
      prints nothing; `grep -n sheet src/style.css` prints nothing.
- [ ] `git status` shows the four deletions, `src/text.ts`, `src/style.css`, `src/components/RollCube.vue`,
      `docs/spec.md`, `README.md`, `CLAUDE.md`, the two status lines, and the test files this spec changed; nothing else
      (no `dist/`, no `docs/log.md`).
- [ ] `git diff docs/spec.md README.md CLAUDE.md` shows only the three edits under "Docs".
- [ ] `npm run dev`, http://localhost:5173 at 390×844: the two lines open the menu (goal cube, two lines, Hints
      switch), the ✕ and Esc close it, Hints on closes it with the first roll's arrow showing, a drag rolls a row. The
      console shows no errors.
- [ ] This spec and feature 4 in `README.md` say `Status: built`.

## Changes

- 2026-12-10: The menu comes back as a sheet from the bottom with a pull down (`GameMenu.vue`, feature 2's
  change), so `src/removed.test.ts` no longer bans the words "sheet" and "pull down" in sources; `HelpSheet.vue`,
  `BottomSheet.vue`, `showModal` and `::backdrop` stay gone.
