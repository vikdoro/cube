# Roll hints

Status: done

Milestone 2 "Tadaroll", feature 2. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll". It builds on feature 1, `src/roll/model.ts` (spec `01-roll-model.md`). The
reference is `prototypes/roll/index.html`: `HALF`, `PAIRS`, `ROUTINES`, `rollCells`, `allWhite`, `spins`,
`planRoll`, `startRoutine`, `follow` and `progress` are what this ports.

## Goal

A pure TypeScript module, `src/roll/hints.ts`, that plans the hint from any board and keeps the plan in step with
each roll. Step 1 gets every white on top in the fewest rolls; step 2 turns the cubes with the cheapest series of two
routines that keep white on top (a half spin of one cube, 6 rolls; quarter spins of two cubes in a row or column, 5
rolls). Feature 8 draws it (arrow, frame, Next, progress); this feature is the planner and its tracking only.

## Non-goals

- Nothing on screen, no Vue, no change to `App.vue` or `src/text.ts` (feature 8). No import of `vue` or `flatcube`.
- No player-facing wording: routines carry a `kind` and their `cells`, and feature 8 turns those into words in
  `src/text.ts` (the prototype's "Half spin: top left cube" strings stay out of this module).
- No dimming (decided 2026-12-09): `pieces` is only for the frame round the cubes the current routine changes.
- No hint inside `Game`, no saving (feature 3 saves the game and the Hints setting, not the hint; it is replanned).
- No Hints setting: whether hints are on is the caller's state.
- `src/roll/model.ts` is not changed: everything needed is already exported (`MOVES`, `MOVE_IDS`, `SOLVED`, `rolled`,
  `byCell`, `solved`, `Board`, `MoveId`).

## Behavior

### Cells

A plan works on the ways up by cell (`byCell(board)`, a `string[]` of 4), since the cubes look alike.

- `rollCells(cells, id)`: the ways up by cell after roll `id`: equal to `byCell(turned(board, id))` for any board.
  Returns a new array.
- `allWhite(cells)`: every way up has `'W'` first (on top).

### The routines

- `HALF = ['r0+', 'c0+', 'r0+', 'c0-', 'r0-', 'c0-']`: the top left cube spins half way round.
- `ROUTINES`: twelve, in the prototype's order (the spin search depends on it):

| # | kind | cells | moves |
|---|---|---|---|
| 0 | half | [0] | r0+ c0+ r0+ c0- r0- c0- |
| 1 | half | [1] | r0+ c1+ r0+ c1- r0- c1- |
| 2 | half | [2] | r1+ c0+ r1+ c0- r1- c0- |
| 3 | half | [3] | r1+ c1+ r1+ c1- r1- c1- |
| 4 | quarter | [1, 3] | r0+ r1+ c0+ r0- r1- |
| 5 | quarter | [1, 3] | r1+ r0+ c0- r1- r0- |
| 6 | quarter | [0, 2] | r0+ r1+ c1+ r0- r1- |
| 7 | quarter | [0, 2] | r1+ r0+ c1- r1- r0- |
| 8 | quarter | [2, 3] | c0+ c1+ r0+ c0- c1- |
| 9 | quarter | [2, 3] | c1+ c0+ r0- c1- c0- |
| 10 | quarter | [0, 1] | c0+ c1+ r1+ c0- c1- |
| 11 | quarter | [0, 1] | c1+ c0+ r1- c1- c0- |

  The half spins are `HALF` with the row and column numbers shifted to the cube's cell (the prototype's
  `(+m[1] + (row or column of c)) % 2`). Each quarter routine comes twice: its moves, then the same moves reversed
  with each one's `inv` (turning the other way). From solved, each routine leaves every white on top and changes only
  the ways up on its `cells`: a half spin gives `'WYGBRO'`; a quarter routine gives both its cells the same quarter
  way up (`'WYROBG'` or `'WYORGB'`). (Quarter routines swap the two cubes' cells; that is why `pieces` exists.)

### Spins (step 2's search)

`spins(cells)`: the cheapest series of routines, by total rolls, from a white-up position to solved, as
`{ cost, path }` (`path` the `ROUTINES` entries in order, `cost` the sum of their move counts).

- `null` if not every white is on top (or, which the rolls never reach, no series solves it).
- From solved: `{ cost: 0, path: [] }`.
- The prototype's search, kept exactly so the plans match it: a cheapest-first search keyed by `cells.join()`; the
  next position is the open one of least cost, the first in the open set's insertion order on ties (a `reduce` with
  `<=`); the routines are tried in `ROUTINES` order, and a position's cost and path are replaced only by a strictly
  cheaper one. It stops when the position taken is solved.
- Every one of the 96 white-up positions the rolls reach is solved within 20 rolls (checked against the prototype).

### Planning

`planRoll(board): Hint | null`: the next stage to show.

- Solved board: `null`.
- Every white on top: step 2. `routines` is `spins(byCell(board)).path`, `r: 0`, and the hint starts routine 0 (see
  "Starting a routine").
- Otherwise step 1: a breadth-first search from `byCell(board)`, trying the rolls in `MOVE_IDS` order and skipping
  positions already seen (by `cells.join()`, the start included). At the first layer with any white-up position, the
  one with the least `spins(...).cost` is taken, the first found on ties (a stable sort). The hint is
  `{ steps: <its rolls, each { move, back: false }>, pos: 0, routines: null, r: 0, pieces: [] }`.
- So step 1 never takes more rolls than the fewest that get every white on top (at most 5 from any board), and of
  those nearest landings it takes one with the least spinning left.
- Deterministic and plain JSON (no `Map`, `Set`, functions or `undefined` in it).

Starting a routine `r` (a private helper, the prototype's `startRoutine`): `steps` its moves as
`{ move, back: false }`, `pos: 0`, `routines` and `r` kept, `pieces` the cubes now on its cells
(`rt.cells.map(c => board.at.indexOf(c))`).

From the first scramble (`firstGame()`), as the prototype: step 1 is `r0+ c1- r1+ r1+`; then routines 4 and 6
(`pieces` `[3, 1]`, then `[2, 0]`); 14 rolls in all. From the prototype's second full scramble (`r1- r0+ r1- r0- c0+
r1- r0- c0- c0- r1+ r0- c1+`): step 1 `c0+ r0+ r0+ c1+`, then routines 0 and 3 (`pieces` `[0]`).

### Following

`follow(hint, board, id): Hint | null`: the hint after roll `id` turned the board into `board`, whether the roll was
by hand, by Next or by stepping back. For stepping back, `id` is the `inv` of the roll taken off `hist` (the roll that
actually turned the board). Never changes the hint it is given; returns a new one (or the result of `planRoll`). In
this order:

1. `hint` is `null`: `null` (no hint, no plan; the caller plans with `planRoll` when it wants one).
2. `board` is solved: `null`.
3. `id` is the planned roll (`steps[pos].move`): `pos + 1`.
4. `pos > 0` and `id` is the `inv` of the roll before (`steps[pos - 1].move`): `pos - 1`. This is how stepping back
   moves the plan back, and rolling the last planned roll back by hand does the same.
5. In step 2 (`routines` not `null`), any other roll: a take-back step `{ move: MOVES[id].inv, back: true }` is put in
   at `pos` (pos stays). Several off-plan rolls stack, the latest first. This holds at `pos` 0 of a routine too
   (stepping back from the start of a routine adds the roll that redoes it).
6. In step 1, any other roll: `planRoll(board)` (replan).

Then, if `pos` reached the end of `steps`: the next routine (`r + 1`, started on `board`) if step 2 has one, else
`planRoll(board)` (end of step 1 → step 2's plan).

Following the hint's rolls (`nextRoll`) from any scramble ends solved, the hint going to `null` on the solving roll,
in at most 25 rolls. Mixed with any hand rolls and steps back it still ends solved, and the hint is `null` exactly
when the board is solved.

### What the board shows (for feature 8)

- `nextRoll(hint)`: `steps[pos].move`, or `null` for no hint (the arrow and Next).
- `framed(hint, board)`: the cells the current routine's cubes are on now, `pieces.map(p => board.at[p])`; `[]` in
  step 1 (the frame; it follows the cubes as they roll).
- `progress(hint)`: `{ stage, stages, kind, rolls, done, back }`, as the prototype's `progress`:
  - `stage`: `0` in step 1, `r + 1` in step 2; `stages`: `2` in step 1, `routines.length + 1` in step 2 (the dots).
  - `kind`: `'white'` in step 1, else the routine's `kind` (feature 8 names it).
  - `rolls`: the moves of the steps that are not take-backs (a box each); `done`: how many of those are before `pos`;
    `back`: the step at `pos` is a take-back.

## Design

### `src/roll/hints.ts` (new; pure, no Vue)

A stub with these exports is already there so the tests load; replace its body (keep the names and types).

```ts
import type { Board, MoveId } from './model'

export type Kind = 'half' | 'quarter'
export type Stage = 'white' | Kind
export interface Routine { kind: Kind; cells: readonly number[]; moves: readonly MoveId[] }
export interface Step { move: MoveId; back: boolean }   // back: a take-back put in after a roll off the plan
export interface Hint {
  steps: readonly Step[]               // the current stage's rolls, take-backs included
  pos: number                          // how far along
  routines: readonly Routine[] | null  // step 2's whole plan; null in step 1
  r: number                            // the routine being done
  pieces: readonly number[]            // the cubes the current routine changes; [] in step 1
}
export interface Spins { cost: number; path: Routine[] }
export interface Progress { stage: number; stages: number; kind: Stage; rolls: MoveId[]; done: number; back: boolean }

export const HALF: readonly MoveId[]
export const ROUTINES: readonly Routine[]
export function rollCells(cells: readonly string[], id: MoveId): string[]
export function allWhite(cells: readonly string[]): boolean
export function spins(cells: readonly string[]): Spins | null
export function planRoll(b: Board): Hint | null
export function follow(h: Hint | null, b: Board, id: MoveId): Hint | null
export function nextRoll(h: Hint | null): MoveId | null
export function framed(h: Hint, b: Board): number[]
export function progress(h: Hint): Progress
```

How the app will use it (features 4 and 8; not built here): the hint lives next to the game, not inside it.

```ts
game = roll(game, id); hint = follow(hint, game, id)                  // a roll by hand or by Next
const id = MOVES[game.hist.at(-1)!].inv; game = stepBack(game); hint = follow(hint, game, id)   // ⌘Z
hint = hintsOn ? planRoll(game) : null                                // Hints switched, new scramble, page load
```

When the hint is `null`, hints are on and the board isn't solved (stepping back from a solve), the caller replans
with `planRoll`.

Decisions:
- **Beside the game, not in it** (the prototype keeps `g.hint`): `Game` stays the plain saved shape from feature 1,
  and the hint is cheap to replan on load, so it is never saved.
- **Pure, returning new hints** (the prototype mutates `h.pos` and splices `h.steps`): the same reasons as the model,
  and `follow` can be tested on frozen input.
- **`follow` takes the board after the roll**, not the game: stepping back and rolling look the same to it, and it
  needs only `at` (for `pieces`) and the ways up.
- **Solved checked on the board, not `won`**: `won` is false after a step back, and a hint on a solved board has
  nothing to show either way. `planRoll` returns `null` on a solved board (the prototype would crash on an empty
  plan).
- **`kind` instead of names**: player-facing words belong in `src/text.ts` (repo rule); feature 8 maps `kind` (and
  `cells`, if it wants "top left") to words.
- **`progress` and `framed` live here**, though feature 8 draws them: they read the hint's insides (take-backs, `r`,
  `pieces`), which keeps feature 8 to drawing.
- **The search kept as the prototype's**, including its tie-breaks, so plans match what was tried; a plan takes a few
  ms (about 20 ms at worst), fine for a roll.
- `PAIRS`, the private flip and `startRoutine` are module-private; `ROUTINES` may be built from them, as the
  prototype does, or written out, as long as it equals the table.
- A short doc comment at the top states the two steps, the routines and the hint's fields, and points to this spec.

### Docs

- `docs/log.md`: one line at the top for this feature (date, what changed, PR link) in the feature's PR.
- `README.md` here: feature 2's `Status:` is moved on by the workflow (`built`, then `done`).

## Test plan

`src/roll/hints.test.ts` (Vitest, already written; imports the source with `?raw` for the purity check, like
`model.test.ts`):

- The routines: `HALF`; `ROUTINES` exactly as the table; from solved each keeps white on top and changes only its
  cells, half spin to `WYGBRO`, quarter to the same quarter way up on both cells.
- Cells: `rollCells` equals `byCell(turned(...))` for 20 seeded scrambles × 8 rolls; `allWhite`.
- Spins: solved costs 0; each routine alone costs at most its length, with `cost` the path's sum; not white-up is
  `null`; every nearest white-up landing of 100 seeded scrambles is solved by its path within 20 rolls.
- Planning: solved is `null`; the first and second fixed scrambles plan as the prototype (exact steps, routines,
  pieces); for 200 seeded scrambles step 1's length equals a plain search's nearest white-up distance, it lands white
  up, and its landing's spin cost is the least of all nearest landings; a white-up board plans step 2 from `spins`
  with routine 0 started; deterministic and JSON-plain.
- Following: 200 seeded scrambles followed by `nextRoll` end solved, hint `null`, in ≤ 25 rolls; on-plan rolls
  advance and start the next routine with its `pieces`; off-plan mid-routine adds take-backs (stacking, also at pos
  0) and still ends solved; stepping back moves the plan back in step 1 and step 2 (back to the exact earlier hint);
  rolling the last planned roll back by hand does too; stepping back over a made take-back restores the off-plan
  hint; off-plan in step 1 replans; solved or `null` gives `null`; 50 seeded runs of mixed Next, hand rolls and steps
  back keep `hint === null` exactly when solved and still end solved; frozen input is never changed.
- What the board shows: `nextRoll`, `framed` (empty in step 1, following the cube that moved), `progress` in step 1
  and mid-routine with a take-back.
- Purity: no `vue`/`flatcube` import, no `localStorage`, `document` or `window`.

The tests were checked against a throwaway implementation of this spec (all 30 pass, `vue-tsc -b` clean); with the
stub, 29 fail with "Roll hints not built yet" (or on the empty `ROUTINES`) and the purity test passes.

## Acceptance criteria

- [ ] `src/roll/hints.ts` has the exports above, with no stub left.
- [ ] `npx vitest run src/roll/hints.test.ts` passes without editing the tests (it takes a few seconds).
- [ ] `npm test` and `npm run build` pass.
- [ ] `src/roll/model.ts` is unchanged; nothing outside `src/roll/hints.ts` changes, apart from `docs/log.md` (and this
  feature's status in `README.md`).
- [ ] `docs/log.md` has its line.

No manual check: nothing changes on screen.
