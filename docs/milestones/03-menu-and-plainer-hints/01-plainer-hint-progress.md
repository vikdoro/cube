# Plainer hint progress

Status: done

Milestone 3 "Menu and plainer hints", feature 1. The feature list and its decisions are in `README.md` next to this
file; the plan is `docs/plan.md`, section "3. Menu and plainer hints", point 4 and "Decided" (**no box per roll**,
**dots of one size**, **finished stages keep the dimmer blue**). The reference is `prototypes/roll/index.html`:
`plan(h)` and the `.quiet` / `.pips` / `.label` CSS. It changes what milestone 2, feature 8
(`docs/milestones/02-tadaroll/08-hints-on-the-board.md`) put under Next; that spec is history and stays as it is.

## Goal

With Hints on, under Next the hint's progress is a dot per stage, all the same size (the current one blue, finished
ones a dimmer blue, later ones grey), and the stage's name. The box per roll goes, with its arrows and its "Roll n of
m", and so does everything in the code that only served it.

## Non-goals

- **No change to the hint itself**: `planRoll`, `follow`, `nextRoll`, `framed`, the `Hint` shape, `useRoll`,
  `RollBoard` (arrow and frame), Next, Scramble, the save, the keys, analytics. A roll off the plan mid-routine still
  adds the take-back roll and its arrow shows on the board; only the orange box that also showed it goes.
- **Short screens are feature 5's.** `App.vue`'s `@media (max-height: 700px)` rule (`.under`, `.row`) and its test
  stay. In `HintProgress.vue` only the part of that rule for the boxes (`.segs span`) goes; its `.quiet` and `.label`
  parts stay for feature 5 to measure.
- `docs/spec.md`, `README.md`, `docs/log.md`, `CLAUDE.md` are not touched (feature 6 updates them once;
  `src/docs.test.ts` pins them). The milestone-2 specs are not edited.
- No new words, no animation (the dots change colour with the existing `.2s` fade only).

## Behavior

### The progress (`HintProgress.vue`)

Prop `progress: Progress`. Markup, and nothing else:

```html
<div class="quiet">
  <div class="pips" role="img" aria-label="Stage {stage+1} of {stages}">   <!-- hintStage(stage + 1, stages) -->
    <i class="done|now|(none)"></i> × stages   <!-- i < stage: done; i === stage: now; later: no class -->
  </div>
  <div class="label">{STAGE_NAMES[kind]}</div>
</div>
```

An empty class may render as `class=""` or be left out. No `.segs`, no `<span>`, no arrows, no "Roll n of m".

Scoped CSS, the prototype's (colours as now):
- `.quiet { display: grid; gap: 10px; justify-items: center; padding-inline: 8px; }` (unchanged)
- `.pips { display: flex; gap: 7px; align-items: center; }` (gap 6px → 7px)
- `.pips i { width: 8px; height: 8px; border-radius: 50%; background: var(--fill-press); transition:
  background-color .2s; }` (round; no width transition)
- `.pips i.done { background: rgba(10, 132, 255, .45); }`
- `.pips i.now { background: var(--accent); }` (no `width: 22px`: every dot is the same size)
- `.label { color: var(--muted); font: 600 13px var(--round); margin-top: -4px; }` (unchanged)
- last, with its one-line comment reworded (no "boxes"): `@media (max-height: 700px) { .quiet { gap: 6px; } .label {
  margin-top: -2px; } }` (the `.segs span` part goes).

All `.segs` rules go. Update the header comment (what it shows now; spec: this file).

### Where it shows (`App.vue`)

Unchanged: `<Transition name="fade"><HintProgress v-if="steps" :progress="steps" /></Transition>` after `.row` in
`.under`, from `progress(hint)`. Update its top comment only if it mentions boxes.

### `progress()` (`src/roll/hints.ts`)

`export interface Progress { stage: number; stages: number; kind: Stage }`. `progress(h)` returns exactly those three,
computed as now (`stage`: `h.routines ? h.r + 1 : 0`; `stages`: `h.routines ? h.routines.length + 1 : 2`; `kind`:
`h.routines ? h.routines[h.r].kind : 'white'`). `rolls`, `done` and `back` go (nothing outside `HintProgress` and
tests reads them: checked in `useRoll.ts`, `analytics.ts`, `App.vue`, `RollBoard.vue`). Fix its comment ("a box
each…" goes). `MoveId` stays imported if still used elsewhere in the file (it is).

### Words (`src/text.ts`)

`hintRoll` and `rollArrow` go (only `HintProgress.vue` used them), and the comment above `hintStage` loses "and the
roll boxes". `hintStage`, `STAGE_NAMES`, `NEXT_LABEL` stay. No arrow characters (→ ← ↑ ↓) are left in `text.ts`.

## Design

Files: `src/components/HintProgress.vue`, `src/roll/hints.ts`, `src/text.ts` (and `src/App.vue`'s comment only if
it names the boxes). Nothing else in `src/` changes apart from the tests below.

Why `role="img"` stays on `.pips` although the prototype has only `aria-label`: an `aria-label` on a plain `div` is
not reliably read; with the role the dots are one picture, read as "Stage 2 of 4", as before.

Why the short-screen rule keeps `.quiet` / `.label`: the README gives the measuring and the decision to feature 5;
dropping them here would change spacing that feature hasn't measured.

## Test plan

Vitest, strings (SSR) and `?raw` sources; literal regexes only (no `new RegExp(variable)`, Semgrep).

- `src/components/HintProgress.test.ts` (rewritten): one block of dots then the name and nothing else; dot classes
  for stage 0/2, 1/4, 2/3; `role="img"` and `hintStage` label; the stage names; no `.segs`, `<span>`, arrows or
  "Roll n" in the markup and no `segs`/`undo`/`rollArrow`/`hintRoll`/`progress.rolls|done|back` in the source; the
  CSS above (dots 8×8, `border-radius: 50%`, gap 7px, `.now` and `.done` hold only their background, no width
  transition); the short-screen rule last, holding only `.quiet` and `.label`. (Replaces the milestone-2 tests for
  the boxes, the `undo` box, "Roll n of m" and the `.segs span` short-screen part.)
- `src/roll/hints.test.ts`, "gives the progress": `{ stage, stages, kind }` only, in step 1, in step 2, and
  unchanged while a take-back is next (`h.steps[h.pos].back` is still true: the planner is unchanged).
- `src/text.test.ts`: the feature-8 test drops `hintRoll` / `rollArrow`; new "keep no words for the boxes per roll":
  neither exists, no `Roll ${` or arrow characters in the source.
- `src/composables/useRoll.test.ts`, "kept in step with the rolls": the two tests that read `progress().done` /
  `.back` now read the hint (`pos`, `steps[pos].back`), and the off-plan one also checks the progress is unchanged.
  The take-back's arrow (`nextRoll` is the inverse) is still checked there.
- `src/App.test.ts`, "shows Next … and the progress (dots, no boxes) under its row": a dot (`<i>`) per stage and no
  `<span>` / `.segs` instead of a box per roll. The short-screen test in "the app" is unchanged.

Checked against a throwaway build of this spec: all 341 tests pass and `npm run build` is clean. Before it, 11 fail
(HintProgress 7, hints 1, text 1, useRoll 1, App 1), 330 pass.

## Acceptance criteria

- [ ] `npx vitest run src/components/HintProgress.test.ts src/roll/hints.test.ts src/text.test.ts
  src/composables/useRoll.test.ts src/App.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `grep -rnE "hintRoll|rollArrow|segs|\.undo|progress\.(rolls|done|back)" src --include=*.vue --include=*.ts`
  prints nothing outside test files' "is gone" checks (`HintProgress.test.ts`, `text.test.ts`).
- [ ] `git diff --stat` touches only `HintProgress.vue`, `hints.ts`, `text.ts` (and `App.vue`'s comment if needed),
  the five tests above and this milestone's docs; not `docs/spec.md`, `README.md`, `docs/log.md`.

By eye, `npm run dev`, http://localhost:5173, dev tools' device mode at 390×844, next to `prototypes/roll/index.html`
(Hints on). Fixture: `localStorage.removeItem('tadaroll')` in the console, reload, open the ?, turn Hints on (the
fixed first scramble: step 1 is 4 rolls, then quarter spins of the right column, then of the left).

- [ ] Under Next: two round dots of the same size, the first blue, the second grey, 7px apart, and "Whites on top"
  under them. No boxes.
- [ ] Press Next four times: three dots, the first dimmer blue, the second blue, the third grey, all the same size;
  the name reads "Quarter spins".
- [ ] Mid-routine, drag a line other than the arrow's: the arrow on the board turns to the way back; the dots and the
  name don't change; Next (or dragging it back) puts the plan back.
- [ ] Press Next to the end: the progress fades out with the arrow and Next, Scramble fades in.
- [ ] VoiceOver reads the dots as "Stage 1 of 2" (and nothing for the rolls).

## Open questions (with what this spec chose)

- The short-screen rule's `.quiet` / `.label` parts in `HintProgress.vue` stay (feature 5 measures and decides);
  only `.segs span` goes.
- `role="img"` stays on the dots (the prototype has none) so the label is read.
- `App.test.ts` still builds one regex with `new RegExp(...)` from `NEXT_LABEL` (milestone 2, untouched here); if
  Semgrep flags it, it is not this feature's change.
