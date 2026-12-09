# Hints on the board

Status: done

Milestone 2 "Tadaroll", feature 8. The feature list and its decisions are in `README.md` next to this file (notably
**no dimming**: only the frame marks the cubes a routine changes); the plan is `docs/plan.md`, section "2. Tadaroll",
point 5. The reference is `prototypes/roll/index.html`: `guideSVG` (the arrow and the frame), the Next button in
`shell` (`.roundbtn`, `ICONS.next`), `plan(h)` and `progress(h)` (the dots, the name, the boxes), the `.quiet` /
`.pips` / `.label` / `.segs` CSS, `paint` (what shows when) and `follow` / `act('next')` / `act('hints')` / `deal()`
(when the hint is planned and kept). Ignore its dimming (`.still`, `.dim`, the `still` toggle in `paint`). It builds
on features 2 (`src/roll/hints.ts`, unchanged), 3 (the save, unchanged), 4 (`useRoll`, `RollBoard`), 6 (the `.under`
› `.row` › `.mid` slot) and 7 (`setHints`).

## Goal

With Hints on and the board not solved, the board shows the roll to make next: an arrow on that row or column, a
thin blue frame round the cubes the current routine changes, a round Next button that makes the roll, and under it
the hint's progress (a dot per stage, the stage's name, a box per roll). Rolling by hand follows the hint; a roll off
the plan mid-routine shows the roll that takes it back. On solve it all goes and Scramble shows.

## Non-goals

- **No keyboard** (N and ⌘Z / Ctrl+Z are feature 9). This feature adds `stepBack()` to `useRoll` so the plan has
  one place to keep in step with it, but nothing on screen calls it yet.
- **No analytics** (feature 10). Don't touch `analytics.ts` or `main.ts`.
- **No dimming or greying** of the cubes outside the frame (README decision, 2026-12-09).
- The hint is **never saved** (feature 3's shape stays `{ v, game, hints }`); a reload plans again.
- No change to `src/roll/hints.ts`, `model.ts`, `save.ts`, `drag.ts`, `RollCube.vue`, `TopBar.vue`,
  `HelpSheet.vue`, `BottomSheet.vue`, `ScrambleButton.vue`, `package.json`, `wrangler.jsonc`; `docs/spec.md` only as
  the 2026-12-09 change says (see Design).
- No fix to the Scramble pill's pressed shade (see Open questions); no transition for the arrow or frame (they jump
  to the new roll while the cubes glide, as in the prototype).

## Behavior

### When the hint exists

`useRoll` keeps one `hint: Hint | null` (the planner's object from `hints.ts`), in memory only. The rule, after every
change below: **with Hints on, `hint` is non-null exactly while the board is not solved; with Hints off it is null.**

- **Load**: `hints ? planRoll(game) : null` (`planRoll` gives null for a solved board).
- **A roll** (`roll(id)`, by drag or Next): after the board changes, with Hints off → null; with a hint →
  `follow(hint, board, id)` (null on solve; moves on, steps back, inserts a take-back or replans as `hints.ts` says);
  with Hints on but no hint (the board was solved, the player rolled on) → `planRoll(board)`.
- **Step back** (`stepBack()`): if `game.hist` is empty, nothing (no write, nothing changes). Otherwise the roll that
  undoes the last one, `id = MOVES[last].inv`, is noted as the slide (`slides(game, id)`, on the board before the
  step), the game becomes `model.stepBack(game)`, and the hint is updated exactly as for a roll with that `id` (so a
  step back on the plan moves the plan back; one back from the solved board plans again). Saved once.
- **Next** (`next()`): `nextRoll(hint)`; if there is one, `roll(it)` — the same path as a drag (slide, save, follow).
  Without a hint, nothing (no write).
- **Scramble**: after the new board is dealt, `hints ? planRoll(board) : null`.
- **setHints(on)**: on → `planRoll(game)` (null if solved); off → null. Still saves once, still the one place
  `hints.value =` is written. Turning Hints on by the sheet shows the hint at once (the sheet closes itself after
  260ms, feature 7).

### On the board (`RollBoard`)

Two new optional props, `arrow?: MoveId | null` and `frame?: readonly number[]` (cells). When `arrow` is set or
`frame` is non-empty, an `<svg class="guide" viewBox="0 0 100 100" aria-hidden="true">` is drawn after the cubes and
the slide copies (on top), absolutely over the whole board (`.guide { position: absolute; inset: 0; width: 100%;
height: 100%; pointer-events: none }`), so it never takes a drag. In it, in this order:

1. one `<rect>` per cell in `frame`, in the given order: `x`, `y`, `width`, `height`, `rx` from
   `frameBox(cell)` (`x`/`y` = the cell's centre minus half `CUBE_WIDTH`, `width`/`height` = `CUBE_WIDTH`,
   `rx` = 12% of it), `fill="none" stroke="var(--accent)" stroke-width="1.4"`;
2. if `arrow`, two `<path d={arrowPath(arrow)} fill="none" stroke-linecap="round" stroke-linejoin="round">`: first
   `stroke="#000" stroke-width="5.5"` (the under-stroke), then `stroke="var(--accent)" stroke-width="2.6"`.

`arrowPath(id)` is the prototype's: along the middle of the row (y = that row's cell centre) or column (x = that
column's centre), from 30 to 70 (`+`) or 70 to 30 (`-`), with a head 6 back and 5 either side at the end it goes to.
For example `r0+` → `M30 25.5L70 25.5M64 20.5L70 25.5L64 30.5`, `c1-` → `M74.5 70L74.5 30M69.5 36L74.5 30L79.5 36`.
Numbers print with no trailing zeros (template literals of the numbers, as in the prototype).

The cubes' markup is the same with or without the guide: no class, opacity or filter is added (no dimming).

### Under the board (`App.vue`)

- `.under` › `.row` › `.mid` holds, overlaid, `<Transition name="fade"><ScrambleButton v-if="done" …/></Transition>`
  (as now) then `<Transition name="fade"><NextButton v-if="hint" @click="next" /></Transition>`. They never show
  together (the hint is null on a solved board).
- After the `.row`, still in `.under`: `<Transition name="fade"><HintProgress v-if="steps" :progress="steps" />
  </Transition>`, where `steps = computed(() => hint.value && progress(hint.value))` (any names; the test reads
  `v-if="\w+" :progress="\w+"`).
- `RollBoard` gets `:arrow` = `nextRoll(hint)` and `:frame` = `hint ? framed(hint, game) : []` (computeds). In step 1
  `framed` is `[]`, so only the arrow shows; in step 2 the routine's cubes are framed wherever they are now.

### Next (`NextButton.vue`)

`<button type="button" class="roundbtn" :aria-label="NEXT_LABEL">` with the prototype's 24px icon:
`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2"
stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` holding `<path d="M6 5.5 15 12l-9 6.5z"
fill="currentColor"/>` then `<path d="M18.5 5.5v13"/>`. Nothing else inside. The click falls through to the root
(no emit of its own). Its look is the existing `.roundbtn` in `style.css`: 52px round, blue icon on `--card`; **its
pressed state is `.roundbtn:active` → `--fill-press`**, which works for it because it has no `.go`. Update the
comment above `.roundbtn` ("Next later") to say both now use it; no other CSS change there.

### The progress (`HintProgress.vue`)

Prop `progress: Progress` (from `hints.ts`). Markup:

```html
<div class="quiet">
  <div class="pips" role="img" aria-label="Stage {stage+1} of {stages}">   <!-- hintStage(stage + 1, stages) -->
    <i class="done|now|(none)"></i> × stages   <!-- i < stage: done; i === stage: now -->
  </div>
  <div class="label">{STAGE_NAMES[kind]}</div>
  <div class="segs" role="img" aria-label="Roll {done+1} of {rolls.length}">   <!-- hintRoll(done + 1, rolls.length) -->
    <span class="done|now|undo|(none)">{rollArrow(roll)}</span> × rolls   <!-- i < done: done; i === done: back ? undo : now -->
  </div>
</div>
```

An empty class may render as `class=""` or be left out. `role="img"` with a label makes each row one thing for a
screen reader (the arrows aren't read one by one). Scoped CSS, the prototype's: `.quiet { display: grid; gap: 10px;
justify-items: center; padding-inline: 8px }`, `.pips { display: flex; gap: 6px; align-items: center }`,
`.pips i { width: 8px; height: 8px; border-radius: 4px; background: var(--fill-press); transition: width .2s,
background-color .2s }`, `.pips i.done { background: rgba(10,132,255,.45) }`, `.pips i.now { width: 22px;
background: var(--accent) }`, `.label { color: var(--muted); font: 600 13px var(--round); margin-top: -4px }`,
`.segs { display: flex; gap: 6px; width: 100% }`, `.segs span { flex: 1; height: 40px; border-radius: 10px; display:
grid; place-items: center; background: var(--fill); color: var(--muted); font: 700 20px/1 var(--round) }`,
`.segs span.done { background: rgba(10,132,255,.22); color: var(--accent) }`, `.segs span.now { background:
var(--accent); color: #fff }`, `.segs span.undo { background: var(--orange); color: #000 }`.

### Short screens (390×667)

At 390×667 (iPhone SE, dev tools' device mode) the progress was cut off by about 15px: the stage is 595px tall
(667 less the 56px bar and the 16px bottom padding), the board 359px (96% of 374), centred 28px high, so it ends 449px
down and what hangs under it (24 + 72 + about 81) ends at about 626, past the 611 in view. On screens no taller than
700px only the space under the board tightens; the board's size and place don't change, and nothing changes above
700px (390×844 is as before):

- `App.vue`: `.under` padding-top 24px → 12px; `.row` min-height 72px → 60px (Next is 52px).
- `HintProgress.vue`: `.quiet` gap 10px → 6px; `.label` margin-top -4px → -2px (keeps 4px between the dots and the
  name); `.segs span` height 40px → 34px.

That is 36px less, leaving about 21px under the boxes at 390×667. Nothing scrolls, up/down or sideways.

### Words (`src/text.ts`, no imports)

- `NEXT_LABEL = 'Make the next roll'`
- `STAGE_NAMES: Readonly<Record<'white' | 'half' | 'quarter', string>> = { white: 'Whites on top', half: 'Half
  spin', quarter: 'Quarter spins' }` (the prototype's label is the part of the routine's name before the colon)
- `hintStage(n, of)` → `` `Stage ${n} of ${of}` ``, `hintRoll(n, of)` → `` `Roll ${n} of ${of}` ``
- `rollArrow(id: string)`: `r…+` → `→`, `r…-` → `←`, `c…+` → `↓`, `c…-` → `↑` (by the first and last character)

Don't name anything `stageLabel` (the text test forbids that 3×3 name).

## Design

Short screens (the 2026-12-09 change): one rule at the end of each `<style>`, after everything else (so it outranks
the rules above it; in `App.vue` after the `prefers-reduced-motion` one), each one line, with a one-line comment above
it saying why (the iPhone SE fit):
`@media (max-height: 700px) { .under { padding-top: 12px; } .row { min-height: 60px; } }` in `App.vue`, and
`@media (max-height: 700px) { .quiet { gap: 6px; } .label { margin-top: -2px; } .segs span { height: 34px; } }` in
`HintProgress.vue`. No other CSS changes: not `.stage`, `.boardwrap`, the board or `style.css`. In `docs/spec.md`
remove Next up item 1 (renumber the rest 1–3) and the 390×667 line under Known bugs and limits; nothing else there.
`docs/log.md`: one line at the top.

- `src/roll/geometry.ts`: replace the two stubs with `arrowPath(id: MoveId): string` and `frameBox(cell: number):
  { x; y; size; r }` (pure; use `centre`, `SIZE`, `CUBE_WIDTH`). Rounding `frameBox`'s numbers to 3 decimals is
  fine (tests compare with `toBeCloseTo`), so the markup doesn't carry `1.8500000000000014`.
- `src/composables/useRoll.ts`: replace the stubs. `hint = shallowRef<Hint | null>(hints.value ? planRoll(game.value)
  : null)`, handed out `readonly`. One private helper keeps the hint after a board change by `id` (the rule above),
  used by `roll` and `stepBack`; `scramble` and `setHints` set it directly (replacing their feature-8 comments).
  `next()` and `stepBack()` as above; `stepBack` reuses `slidesOf` and saves once. Update the header comment (specs
  list, what `hint`/`next`/`stepBack` are). The interface's `hint`, `next`, `stepBack` stay as stubbed.
- `src/components/RollBoard.vue`: the two props and the `<svg class="guide">` after the ghosts; the `.guide` rule.
  Comment why it is last and ignores the pointer.
- `src/components/NextButton.vue`, `src/components/HintProgress.vue`: replace the stubs.
- `src/App.vue`: take `hint` and `next` from `useRoll()`; the computeds; the bindings above; update the top comment
  (Next and the progress are no longer "later").
- `src/style.css`: only the `.roundbtn` comment.
- `docs/log.md`: one line at the top.

Why the hint lives in `useRoll`: it must follow every board change (drag, Next, step back, scramble, the switch), and
`useRoll` is the one place all of them pass through. Why it replans after a roll on the solved board: it keeps one
simple rule (hint ⇔ Hints on and not solved), which the screen reads directly; the prototype instead showed nothing
until the next scramble.

## Test plan

Vitest, rendering to a string (no DOM environment; clicks can't run, so wiring is read from `?raw` sources):

- `src/roll/geometry.test.ts`, "the hint on the board (feature 8)": `arrowPath` for all eight rolls (exact strings);
  `frameBox` for the four cells.
- `src/text.test.ts`: the new words.
- `src/composables/useRoll.test.ts`, "the hint (feature 8)": planned on load (Hints on, unsolved) and not otherwise;
  read-only; never saved and replanned on reload; `setHints` on/off (and on with a solved board); scramble with
  Hints on/off; Next makes the hinted roll as a roll would (board, slide, one save, `follow`), does nothing without a
  hint, and pressed until the hint goes ends solved (first scramble + 20 seeded scrambles); a hand roll on the plan
  moves progress on; off plan mid-routine shows the take-back (and Next takes it back); 60 mixed rolls match
  `follow`/`planRoll` and the hint ⇔ not-solved rule; the solving roll drops it; a roll on the solved board replans;
  `stepBack` (board, slide, save, hint back to before; mid-routine after an off-plan roll; from solved replans; no-op
  with no roll; Hints off).
- `src/components/RollBoard.test.ts`, "the hint on the board (feature 8)": no `<svg>` without arrow/frame; the guide
  after the cubes, `viewBox`, `aria-hidden`, `.guide` CSS; the two arrow strokes; the frame rects and their order;
  cubes unchanged (no dimming).
- `src/components/NextButton.test.ts` (new), `src/components/HintProgress.test.ts` (new): markup, words, CSS as
  above.
- `src/App.test.ts`, "the hint on the board (feature 8)": Hints on → arrow (no frame in step 1), frame rects in
  step 2 where `framed` says, Next in `.mid`, progress after the row with the stage name and a box per roll; solved
  with Hints on → Scramble only; Hints off → none; the wiring in `App.vue`.

Short screens (the 2026-12-09 change), read from the `?raw` sources since no test can lay out a page:
`App.test.ts` › "the app" › "tightens the space under the board on short screens only, never the board" (the rules
above stay; the `max-height: 700px` rule is last, holds only `.under` and `.row` with the new values, and names no
board, stage or container unit); `HintProgress.test.ts` › "tightens on short screens only…" (the same for `.quiet`,
`.label`, `.segs span`); `docs.test.ts` › "lists the known limits from the build" (390×667 is gone from Known bugs and
limits and from Next up).

Earlier features' tests are unchanged apart from new imports at the top of `geometry.test.ts`, `RollBoard.test.ts`,
`useRoll.test.ts`, `App.test.ts` and `text.test.ts`.

The tests were checked against a throwaway build of this spec: all 241 pass and `npm run build` is clean. With the
stubs, 37 fail (geometry 2, text 1, useRoll 15, RollBoard 3, NextButton 2, HintProgress 8, App 6), 204 pass, and
`vue-tsc -b` is clean. `src/roll/save.test.ts` has a timing test (under 500 ms; changed 2026-12-09, Viktor: 100 ms → 500 ms, it tripped under the parallel test run) that can trip on a busy machine; it is
not this feature's; rerun it alone if it does.

## Acceptance criteria

- [ ] `npx vitest run src/roll/geometry.test.ts src/text.test.ts src/composables/useRoll.test.ts
  src/components/RollBoard.test.ts src/components/NextButton.test.ts src/components/HintProgress.test.ts
  src/App.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] Short screens (2026-12-09): `npx vitest run src/App.test.ts src/components/HintProgress.test.ts
  src/docs.test.ts` passes without editing the tests; `git diff --stat` touches only `App.vue`, `HintProgress.vue`,
  `docs/spec.md`, `docs/log.md`, this milestone's docs and those three tests.
- [ ] No `STUB` left: `grep -rn "STUB" src` prints nothing.
- [ ] `grep -n "roundbtn" src/style.css` shows the same rules as before (only the comment above them changed).
- [ ] `git diff --stat` touches only `geometry.ts`, `text.ts`, `useRoll.ts`, `RollBoard.vue`, `NextButton.vue`,
  `HintProgress.vue`, `App.vue`, `style.css` (comment), the tests listed above, `docs/log.md` and this milestone's
  docs.
- [ ] `docs/log.md` has its line.

By eye, with `npm run dev` and http://localhost:5173 (dev tools' device mode, iPhone 12/13/14, 390×844, touch on),
next to `prototypes/roll/index.html` for the look. Fixture: the fixed first scramble, with Hints on —
`localStorage.removeItem('tadaroll')` in the console, reload, open the ?, turn Hints on. Its plan is step 1 (4 rolls:
top row right, right column up, bottom row right twice), then quarter spins of the right column (5), then of the left
column (5): 14 Nexts in all. Step 1 shows two stage dots (it doesn't know yet how many routines follow, see
`progress` in `hints.ts`); step 2 shows three.

- [ ] Hints on: the sheet closes and the board shows a blue arrow with a black edge pointing right along the top row;
  no frame; under the board the round Next (blue icon on dark grey), and under it two dots (the first long and
  blue), "Whites on top" and four boxes → ↑ → → (the first blue).
- [ ] Press Next four times: each press rolls the line the arrow showed, with the slide; the boxes fill pale blue
  one by one. After the fourth every cube is white up, there are three dots with the second long, the name reads "Quarter spins", five
  boxes, and a thin blue frame sits round the two cubes in the right column. No cube is dimmed or greyed.
- [ ] Drag the row or column the arrow shows, the way it points: the same as Next. Drag a different one mid-routine:
  the arrow now shows the way back and the current box goes orange; drag it back: the box is blue again and the
  plan carries on.
- [ ] Press Next on to the end: the frame follows its cubes as they move; on the last press the board is solved, the
  arrow, frame, Next and progress fade away and Scramble fades in, with the board never moving.
- [ ] Scramble: the new board comes planned at once (arrow, Next, progress). Half spins show "Half spin" and six
  boxes (scramble until one comes up).
- [ ] Reload mid-plan: the hint is back for the same board. Turn Hints off: arrow, frame, Next and progress go; on
  again: they come back for the board as it is.
- [ ] Press and hold Next: it shades a lighter grey. With a keyboard, Tab reaches Next and Enter makes the roll;
  VoiceOver reads it as "Make the next roll, button", the dots as "Stage 1 of 2", the boxes as "Roll 1 of 4".
- [ ] At 390×844 the progress fits under Next with room to spare and nothing scrolls sideways, spaced as before (the
  boxes 40px tall, 24px from the board to the top of Next's row).
- [ ] At 390×667 (iPhone SE in device mode), mid-plan on the fixture (step 1, four boxes) and on a half spin (six
  boxes): the whole progress shows with room under the boxes, the board is the same size as at 390×844, and the page
  doesn't scroll up/down or sideways (a swipe on the progress moves nothing).

## Open questions (with what this spec chose)

- After a solve, rolling on with Hints on plans again (chosen, for the one simple rule); the prototype showed no hint
  until the next scramble. Easy to switch: only the "no hint" branch of the helper.
- The Scramble pill's pressed shade has no effect (`.roundbtn.go` outranks `.roundbtn:active`). Left alone here;
  Next doesn't have the problem. A one-line fix (`.roundbtn.go:active { … }`) could go with feature 9 or a finding.
- `stepBack()` lands here, unused on screen, so feature 9 only wires ⌘Z / Ctrl+Z to it.

## Changes

- 2026-12-09: At 390×667 (iPhone SE) the hint's progress was cut off at the bottom of the screen; screens up to 700px
  tall now tighten the space under the board (not the board) so it all fits.
