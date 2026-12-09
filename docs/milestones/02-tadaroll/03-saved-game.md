# Saved game

Status: done

Milestone 2 "Tadaroll", feature 3. The feature list and its decisions are in `README.md` next to this file; the plan
is `docs/plan.md`, section "2. Tadaroll". The reference is `prototypes/roll/index.html` (`STORE_KEY`, `freshState`,
`load`, `save`). It builds on `src/roll/model.ts` (feature 1) and leaves `src/roll/hints.ts` (feature 2) alone.

## Goal

A small module, `src/roll/save.ts`, that keeps the game in progress and the Hints setting in `localStorage` under a
new key, and gives them back on a reload. Anything missing, old, broken or impossible loads as a fresh game: the
fixed first scramble with hints off. Storage that throws leaves the game working, just unsaved. Feature 4 wires it
into the screen (load once, save after each roll); feature 7 saves the Hints switch through it.

## Non-goals

- No Vue, no composable, no change to `App.vue` or anything on screen (features 4 and 7).
- **The hint is not saved.** It is replanned on load with `planRoll(game)` when Hints is on (decided in feature 2:
  the hint lives beside the game, and a plan takes a few ms). The prototype saves `g.hint`; this does not.
- No change to `src/storage.ts` or the 3×3 app's `practice` key: it is not read, written or removed (feature 5 deletes
  the 3×3 and decides what happens to `storage.ts`).
- No migration from the prototype's `proto-roll-v3` key (different origin) or any other old shape: old data loads as
  a fresh game.
- No removing or rewriting of bad data on load; the next save overwrites it.
- No limit on the length of `hist`.
- No change to `model.ts` or `hints.ts`.

## Behavior

### What is stored

- One key, `ROLL_KEY = 'tadaroll'`, holding one JSON string:
  `{ "v": 1, "game": { "at": [...], "rot": [...], "hist": [...], "won": false }, "hints": true }`.
- `v` is `VERSION` (1). A future change of shape bumps it, and old data then loads as a fresh game.
- `saveRoll` writes only `v`, the game's four fields (`at`, `rot`, `hist`, `won`) and `hints`, whatever else the
  objects carry. It does not change what it is given (frozen input is fine).

### Loading

`loadRoll()` reads `localStorage` when called (never at import), parses the string and hands it to `readSaved`; on
`null` (or any error) it returns `freshSave()`. It never throws and never writes.

`readSaved(x: unknown)` returns `{ game, hints }` built from fresh arrays (not the objects it was given, which it
does not change), with only the four game fields, or `null` when any of these fail:

- `x` is a plain object (not an array), `x.v === VERSION` (the number 1), `typeof x.hints === 'boolean'`.
- `x.game` is a plain object (not an array).
- `at`: an array of 4 integers that is a permutation of 0–3.
- `rot`: an array of 4 strings, each one of the 24 ways up a cube can be (reachable from `SOLVED` by `rolled`).
- `hist`: an array where every item passes `isMoveId`.
- `won`: a boolean; `true` only if the board is solved (`solved(game)`). A solved board with `won: false` is fine
  (a step back onto solved gives that).
- The board can be reached: `reachable(byCell(game))`.

Extra fields anywhere (the prototype's `hint`, `variant`, `moves`) are dropped, not a reason to turn the data down;
a missing or wrong `v` is (so the prototype's shape and the 3×3's `{ level, seen, ... }` are turned down).

`hist` is not checked against the board: stepping back through any list of valid rolls from a reachable board stays
on reachable boards, so it can't break the game.

### Which boards can be reached

`reachable(cells)` takes the ways up by cell (`byCell(board)`) and says whether rolls can get there from solved. The
cubes look alike, so `at` doesn't matter. Only 41,472 of the 24⁴ = 331,776 boards by cell can be reached (96 of the
256 white-up ones). Data saved by the app always passes; the check is for hand-edited or corrupt data, because an
unreachable board can never be solved and makes `planRoll` throw or return `null` (in `planRoll`, `spins(...)!` is
`null` for 160 of the white-up boards).

- Any string array that isn't 4 known ways up returns `false` (no throw).
- It must agree with a search from solved over the eight rolls (the tests compare it on all 256 white-up boards and
  3,000 random ones).
- The first call from a cold import takes under 500 ms on the test machine. (Changed 2026-12-09, Viktor: 100 ms → 500 ms; it tripped under the parallel test run.) A search over strings (about 190 ms)
  is too slow; one over whole numbers (each way up as 0–23, a board as `a + 24b + 576c + 13824d`, roll tables built
  from `rolled`, the set built once on the first call and kept in the module) takes about 25 ms. A cheaper invariant
  is fine if it agrees with the search; parity (an even total of quarter rolls from solved across the four cubes)
  is part of it but only halves the count, so it is not enough on its own.

### Saving

`saveRoll(s)` writes `ROLL_KEY` once with `JSON.stringify({ v: VERSION, game: { at, rot, hist, won }, hints })`. If
`localStorage` is missing, its getter throws, or `setItem` throws (private mode, quota), it does nothing and doesn't
throw.

### A fresh game

`freshSave()` returns `{ game: firstGame(), hints: false }`, a new object each call.

## Design

### `src/roll/save.ts` (new)

A stub with these exports is already there so the tests load; replace its body (keep the names and types).

```ts
import type { Game } from './model'

export const ROLL_KEY = 'tadaroll'
export const VERSION = 1
export interface Saved { game: Game; hints: boolean }

export function freshSave(): Saved
export function reachable(cells: readonly string[]): boolean
export function readSaved(x: unknown): Saved | null
export function loadRoll(): Saved
export function saveRoll(s: Saved): void
```

How the app will use it (features 4, 7 and 8; not built here):

```ts
const saved = loadRoll(); let game = saved.game, hints = saved.hints
let hint = hints ? planRoll(game) : null          // the hint is replanned, never loaded
game = roll(game, id); saveRoll({ game, hints })  // after each roll, step back or scramble
```

Decisions:
- **Its own module and key, not `src/storage.ts`**: `storage.ts` is the 3×3's `PracticeMemory` and goes with it in
  feature 5; a separate key leaves the 3×3's data alone and makes it load as a fresh game. `save.ts` has its own
  small try/catch read and write (as `storage.ts` does), with `localStorage` touched only inside the `try`, since
  even reading the global can throw.
- **One record for the game and Hints**: they load together, and feature 7 saves Hints with the current game.
- **`v` in the data instead of a versioned key**: one key to find, and a bump turns old data down by the same check.
- **All or nothing**: data that fails any check loads as a whole fresh game, Hints included, rather than saving
  parts of it; it only happens after hand edits or a shape change.
- **`readSaved` and `reachable` are exported** so the checks can be tested without storage.
- **The hint is replanned, not saved**: see Non-goals.
- Imports from `./model` only (`firstGame`, `isMoveId`, `byCell`, `solved`, `rolled`, `SOLVED`, `MOVES`,
  `MOVE_IDS`); `hints.ts`'s `rollCells` may be used, but not `planRoll` or `follow`. No `vue`, `flatcube`,
  `document` or `window`.
- A short doc comment at the top says what is stored, under which key, that the hint is not saved, and points to
  this spec.

### Docs

- `docs/log.md`: one line at the top for this feature (date, what changed, PR link) in the feature's PR.
- `README.md` here: feature 3's `Status:` is moved on by the workflow (`built`, then `done`).

## Test plan

`src/roll/save.test.ts` (Vitest; `localStorage` is replaced with `vi.stubGlobal` by a small object store that notes
every write, and restored after each test):

- A fresh game: `firstGame()` with hints off, a new object each call.
- Which boards can be reached: under 500 ms from a cold import; solved, the first scramble and 50 seeded scrambles
  pass; agrees with the test's own search on all 256 white-up boards (96 pass) and 3,000 random boards (41,472
  reachable in all); a single cube rolled on its own fails, one spun half way passes.
- Reading saved data: a round trip as plain data; won games, games with no rolls, a step back onto solved; extra
  fields dropped (`toStrictEqual`); frozen input not changed and its arrays not handed back; about 40 wrong shapes
  (`v`, `hints`, `game`, each of `at`/`rot`/`hist`/`won`, unreachable, won but not solved) give `null`; the
  prototype's and the 3×3's shapes give `null`; every board it takes can be planned, and an unreachable white-up
  board is turned down.
- Saving and loading: save then load gives the same board, rolls and Hints, stored as `{ v: 1, game, hints }`;
  stepping back after a reload reaches the scramble; a later save replaces an earlier one; one write, only to
  `tadaroll`; frozen input saves; loading writes nothing; missing, broken (`''`, `'{oops'`, `'null'`, …) and
  wrong-shaped data load fresh without throwing; the 3×3's `practice` data loads fresh and is left as it was;
  storage whose methods throw, no `localStorage`, and a `localStorage` getter that throws all leave save and load
  working (load gives a fresh game); storage is read on each call.
- The module: no `vue`/`flatcube` import, no `document`/`window`, no `'practice'`, no `planRoll` or `follow(`.

The tests were checked against a throwaway implementation of this spec (all 28 pass, `vue-tsc -b` clean, the
whole-number search at about 25 ms cold). With the stub, 27 fail with "Saved game not built yet" and the module
test passes.

## Acceptance criteria

- [ ] `src/roll/save.ts` has the exports above, with no stub left.
- [ ] `npx vitest run src/roll/save.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] Nothing changes outside `src/roll/save.ts`, apart from `docs/log.md` (and this feature's status in
  `README.md`); `src/storage.ts`, `model.ts` and `hints.ts` are untouched.
- [ ] `docs/log.md` has its line.

No manual check: nothing changes on screen until feature 4.
