# Roll model

Status: done

Milestone 2 "Tadaroll", feature 1. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll". The reference is `prototypes/roll/index.html` (its top comment is the data
model; `makeRoll`, `addTurn`, `ROLL`/`rolled`, `home`, `turned`, `solved`, `newGame`, `scrambled`, `ROLL_FULL` and
`roll()` / `act('undo')` are what this ports).

## Goal

A pure TypeScript module, `src/roll/model.ts`, for the 2×2 Roll board: where each cube is and its way up, the eight
rolls, a full random scramble, the fixed first scramble, the solved check, rolling and stepping back through the
rolls made since the scramble. Hints (feature 2), saving (feature 3) and the board on screen (feature 4) build on it.

## Non-goals

- No Vue, no component, no change to `App.vue` or anything on screen (feature 4). No import of `vue` or `flatcube`.
- No hints or plan (feature 2): no `hint` field in the game, no `ROUTINES`, `spins`, `planRoll`, `follow`.
- No saving or loading, no `localStorage`, no shape check of saved data beyond `isMoveId` (feature 3).
- No 3×3 or other sizes, no depth levels: no `from`, no `within`, no depth argument to the scramble.
- No move counter field (`moves` in the prototype is `hist.length`).
- No board geometry for drawing (`cells` x/y, `w`, `pitch`): feature 4 owns layout. `wrap` stays, as part of a roll.
- No second fixed scramble (`ROLL_FULL[1]`): only the first is used.
- Nothing removed: the 3×3 code stays as it is (feature 5).

## Behavior

### The board

- 2×2 (`SIZE` 2). Cells: 0 top left, 1 top right, 2 bottom left, 3 bottom right. There are four cubes, numbered 0–3
  ("pieces"); `at[p]` is the cell cube `p` is on, `rot[p]` its way up.
- A way up is a 6-letter string of colours `W Y B G O R` in the order top, bottom, far, near, left, right. Solved is
  `'WYBGOR'` (`SOLVED`). The cubes look alike, so a board is solved when every `rot` is `SOLVED`, whatever `at` is.
- `home()`: `{ at: [0, 1, 2, 3], rot: [SOLVED × 4] }`.
- `rolled(o, way)` gives the way up after a quarter roll, as the prototype's `ROLL` table (new top, bottom, far,
  near, left, right taken from these indices of `o`): `E [4,5,2,3,1,0]` (rolled right), `W [5,4,2,3,0,1]`,
  `S [2,3,1,0,4,5]` (rolled towards you), `N [3,2,0,1,4,5]`.

### The rolls

Eight, ids `r<i>±` (row `i`, `+` right, `-` left) and `c<i>±` (column `i`, `+` down, `-` up), in this order:
`MOVE_IDS = ['r0+', 'r0-', 'c0+', 'c0-', 'r1+', 'r1-', 'c1+', 'c1-']` (the prototype's, which the scramble's
random pick depends on). Each `Move` is `{ to, roll, inv, wrap }`, built as the prototype's `makeRoll(2)`/`addTurn`:

| id | to | roll | inv | wrap |
|---|---|---|---|---|
| r0+ | [1,0,2,3] | E | r0- | {1: [1,0]} |
| r0- | [1,0,2,3] | W | r0+ | {0: [-1,0]} |
| c0+ | [2,1,0,3] | S | c0- | {2: [0,1]} |
| c0- | [2,1,0,3] | N | c0+ | {0: [0,-1]} |
| r1+ | [0,1,3,2] | E | r1- | {3: [1,0]} |
| r1- | [0,1,3,2] | W | r1+ | {2: [-1,0]} |
| c1+ | [0,3,2,1] | S | c1- | {3: [0,1]} |
| c1- | [0,3,2,1] | N | c1+ | {1: [0,-1]} |

- `to[cell]` is the cell the cube on `cell` moves to; `wrap[cell]` is the direction (x, y in cells) the cube on that
  cell leaves the board's edge, for feature 4's slide-in. At 2×2, `+` and `-` move cubes to the same cells but roll
  them opposite ways.
- `turned(board, id)`: each cube moves to `to[at[p]]`; a cube whose cell changes is `rolled` by `roll`, the others keep
  their way up. Returns a new board; the one given is never changed.
- Each roll followed by its `inv` gives back the same board; four of the same roll do too.
- `byCell(board)`: the way up of the cube on each cell, indexed by cell (the prototype's `byCell`; feature 2 plans on
  it).
- `isMoveId(x)`: true only for the eight ids (feature 3 checks saved rolls with it).

### A game

`Game` is a board plus `hist` (the player's rolls since the scramble, oldest first) and `won` (the last roll solved
it). It is plain JSON (arrays of numbers and strings, a boolean), so feature 3 can save it as is, and feature 2 can
keep its hint beside it.

- `newGame(seq)`: `home()` turned by each id of `seq` in order, `hist: []`, `won: false`.
- `FIRST_SCRAMBLE` is the prototype's `ROLL_FULL[0]`:
  `['r0+','r1-','c0+','r1-','c1-','r1-','r1-','r0-','c1-','r1-','c1+','r1-']` (needs both kinds of spin).
  `firstGame()` is `newGame(FIRST_SCRAMBLE)`: `at [2,0,1,3]`, `rot ['YWORBG','GBWYOR','BGORWY','ORYWGB']`, a new
  object each call.
- `FULL` is 40.
- `randomRolls(random = Math.random)`: 40 ids; each pick is `MOVE_IDS[floor(random() × 8)]`, and a pick that is the
  `inv` of the one before is skipped (it still used up a `random()` call) and picked again.
- `scrambled(random = Math.random)`: `newGame(randomRolls(random))`, tried again with fresh rolls from the same
  `random` until the board is not solved. So with the same seed, a first try that isn't solved equals
  `newGame(randomRolls(seed))`.
- `roll(game, id)`: a new game turned by `id`, with `id` added to `hist` and `won` set to whether it is now solved.
  If `game.won` was true, `hist` starts again from `[]` before adding `id` (playing on after a solve is a new count, so
  stepping back can't go back past the solve).
- `stepBack(game)`: with `hist` empty, returns the same `game` object (stepping back past the scramble does nothing).
  Otherwise a new game turned by the `inv` of the last roll in `hist`, that roll dropped, `won: false`. Stepping back
  through every roll since the scramble gives back the scramble exactly (`toEqual`).
- Neither `roll` nor `stepBack` changes the game it is given (they work on frozen input).

## Design

### `src/roll/model.ts` (new; pure, no Vue)

A stub with these exports is already there so the tests load; replace its body (keep the names and types).

```ts
export type Colour = 'W' | 'Y' | 'B' | 'G' | 'O' | 'R'
export type Way = 'E' | 'W' | 'S' | 'N'
export type MoveId = 'r0+' | 'r0-' | 'c0+' | 'c0-' | 'r1+' | 'r1-' | 'c1+' | 'c1-'
export interface Move { to: readonly number[]; roll: Way; inv: MoveId; wrap: Readonly<Partial<Record<number, readonly [number, number]>>> }
export interface Board { at: readonly number[]; rot: readonly string[] }
export interface Game extends Board { hist: readonly MoveId[]; won: boolean }

export const SIZE: number          // 2
export const SOLVED: string        // 'WYBGOR'
export const FULL: number          // 40
export const MOVE_IDS: readonly MoveId[]
export const MOVES: Readonly<Record<MoveId, Move>>
export const FIRST_SCRAMBLE: readonly MoveId[]

export function rolled(o: string, way: Way): string
export function home(): Board
export function turned(b: Board, id: MoveId): Board
export function solved(b: Board): boolean
export function byCell(b: Board): string[]
export function isMoveId(x: unknown): x is MoveId
export function newGame(seq: readonly MoveId[]): Game
export function firstGame(): Game
export function randomRolls(random?: () => number): MoveId[]
export function scrambled(random?: () => number): Game
export function roll(g: Game, id: MoveId): Game
export function stepBack(g: Game): Game
```

Decisions:
- **`src/roll/`**, not `src/cube/`: `src/cube/` holds the 3×3 drills and goes in feature 5; hints will be
  `src/roll/hints.ts` beside this.
- **Pure functions returning new objects** (the prototype mutates `state.game`): matches the repo's pure modules,
  makes Vue reactivity a plain assignment, and lets stepping back be tested exactly.
- **Rolls built from the prototype's `makeRoll`/`addTurn` loop at n = 2**, not a hand-written table, so it reads like
  the reference; the table above is what it must produce.
- **`random` is a parameter** so tests are seeded, as in `src/cube/drills.ts`.
- **`moves` and `from` dropped**: the count is `hist.length`, and there are no depth levels.
- **`rot` stays a string** per cube (not an array) so saved data and hint keys (`cells.join()`) stay as compact as
  the prototype's.
- A short doc comment at the top of the file states the data model (cells, pieces, way-up order, ids), as the
  prototype's top comment does, and points to this spec.

### Docs

- `docs/log.md`: one line at the top for this feature (date, what changed, PR link) in the feature's PR.
- `README.md` here: feature 1's `Status:` is moved on by the workflow (`built`, then `done`).

## Test plan

`src/roll/model.test.ts` (Vitest, already written; reads the module's source with Vite's `?raw` import, so no node
types are needed and it stays in the type check):

- The board: size, `MOVE_IDS` order, `home()`, the eight `MOVES` exactly as the table, `rolled` for each way (and 24
  ways up reachable), a roll moving only its line's cubes, roll + inverse and four of a roll as identity (from solved
  and from the first scramble), `turned` not changing frozen input, `byCell`, `solved` ignoring `at` and catching a
  white-up cube spun half way, `isMoveId`.
- A game: `newGame` shape, `FIRST_SCRAMBLE` and `firstGame()`'s exact board, JSON round trip.
- Scrambling: 200 seeded `randomRolls` are 40 valid ids with no roll undoing the one before; the pick rule
  (`floor(random × 8)`, skipped inverse); 200 seeded `scrambled` never solved and fresh; a first try of 40 × `r0+`
  (solved) is tried again; `scrambled` equals `newGame(randomRolls)` for the same seed.
- Rolling and stepping back: `hist` and `won`; a new count after a solve; stepping back through every roll from 20
  seeded scrambles returns the scramble exactly; one step back after a win; stepping back with no rolls returns the
  same object; `roll`/`stepBack` don't change frozen input.
- Purity: the source imports no `vue`/`flatcube` and touches no `localStorage`, `document` or `window`.

The tests were checked against a throwaway implementation of this spec (all 25 pass, `vue-tsc -b` clean); with the
stub, 24 fail with "Roll model not built yet" and the module test passes.

## Acceptance criteria

- [ ] `src/roll/model.ts` has the exports above, with no stub left.
- [ ] `npx vitest run src/roll/model.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] Nothing outside `src/roll/` changes, apart from `docs/log.md` (and this feature's status in `README.md`).
- [ ] `docs/log.md` has its line.

No manual check: nothing changes on screen.
