# Opening timeline

Status: done

Milestone 1 "Opening", feature 1. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening".

## Goal

Move the proof of concept's geometry and timeline (`src/demo/unfold.ts`) into a pure app module, `src/opening.ts`,
that gives every frame of the opening (about 6.4 s, as in the proof of concept) and when each letter of "Tada" types
into the title. There is one version, played on every load (changed 2026-12-07: there was also a 1.5 s short one for
later visits). Features 2–5 build the component,
the title and the skip on top of it.

## Non-goals

- No component, no change to `App.vue`, `TopBar` or `src/main.ts`'s routing (features 2–5).
- No `localStorage` flag, no reduced-motion handling, no skip (features 4, 5).
- No change to the look or timing of the full version beyond what moving the code needs.
- No change to the engine (`flatcube`); import it only through `flatcube`, `flatcube/board`, `flatcube/vue`
  (`src/boundaries.test.ts`). `src/opening.ts` must not import `vue` or `flatcube/vue`.
- No removal of `src/demo/UnfoldDemo.vue` or the `?unfold` route (feature 6).

## Behavior

Times are milliseconds from the start of the opening. `ms` below 0 is treated as 0 and above its duration as the
duration, so a caller can pass `performance.now() - start` straight in.

### Duration

- 6400 ms.

### Timeline (unchanged from the proof of concept)

Phases, each eased with `easeInOut` from `flatcube/board`: spin 0–2300, rise 2100–3400, lid opens 3300–4600,
dive (camera drops in, dolly zoom) 4300–5600, morph 5600–6400. Pose, camera, lid, lighting, corner matching and
drawing order exactly as `src/demo/unfold.ts` does them today.

### End

At its duration (and any later `ms`), for any state and view:
- every one of the 54 stickers (`key` `'s' + slot`, each exactly once) has the four points of `placements(view)[slot]`,
  in the same order (within floating-point error);
- each sticker's `fill` is the board colour of `faceOf(state[slot])`;
- `plates` is 1 and every body shape (`key` starting `'body'`) has `opacity` 0.

### No folded stickers

- At every frame, every sticker is a convex quadrilateral whose four corners all turn the same way
  (no corner folded over, no bow-tie). A face seen edge-on during the spin is the cube's real geometry, not a fold,
  and passes this (a projected square stays convex).
- From the moment the camera is overhead with the lid past upright (4000 ms on), every
  sticker winds the same way as its board shape and has an area above 20 (board units squared, as `placements` draws
  them). Before that, stickers on faces turned away from the camera, and the lid's underside, wind the other way by
  nature.

### Title beats

The title starts on "cube" (lower case, no letter of "Tada" shown; changed 2026-12-07: was "Cube") and the beats are the times at which each letter appears:
5600, 5600 ("Ta" together, as the morph starts and the plates begin to fade in), 6000, 6000 ("da" together, 400 ms
later, so its 200 ms fade ends before 6400). (Changed 2026-12-07: were 3300, 3520 as the lid opened and 5900, 6120.) `typedAt(ms)` is the letters shown at
`ms`: the beats at or before `ms` (clamped as above), so it is 4 at the end. A letter's beat is the moment it starts to type in; how it animates is feature 3's.

## Design

### `src/opening.ts` (new, pure, no Vue)

Built from `src/demo/unfold.ts`; same internals (`V3` helpers, `COLOURS`, `MID`/`RIM`/`ABOVE_RIM`/`FINAL_DIST`/`FOCAL`,
`LID_FAR_HALF`/`LID_OPEN`, `Pose`, `swing`, `faces`, `camera`, the cached `cornerMatch`, `LIGHT`). Exports:

```ts
export interface Opening {
  /** How long it lasts. */
  ms: number
  /** When each letter of "Tada" starts to type in, in order. */
  beats: readonly number[]
}

export const OPENING: Readonly<Opening>   // { ms: 6400, beats: [5600, 5600, 6000, 6000] }

export interface Shape { key: string; points: Polygon; fill: string; shade: number; opacity: number }  // as today
export interface Frame { shapes: Shape[]; plates: number }

/** Everything to draw at `ms` into the opening, back to front, and how far the plates have faded in. */
export function frameAt(state: CubeState, view: View, ms: number): Frame

/** How many letters of "Tada" show at `ms` into the opening (0–4). */
export function typedAt(ms: number): number
```

- `poseAt(ms)` (internal) clamps `ms` to `[0, OPENING.ms]` and returns the pose; `frameAt` is otherwise the proof of
  concept's.
- `TOTAL_MS` goes; callers use `OPENING.ms`.
- One version, no `version` argument and no `typed` start count (changed 2026-12-07): every load plays the same
  opening, so a version choice would be dead code.

### `src/demo/` (decision)

`UnfoldDemo.vue` imports from `../opening` (`frameAt`, `OPENING.ms`, `typedAt(ms)` in place of its own `BEATS`), and `src/demo/unfold.ts` and `src/demo/unfold.test.ts` are deleted: one copy of the geometry, and
the demo keeps working (`?unfold`) until feature 6 removes it. Its behaviour must not change.

### Docs

- `docs/log.md`: one line at the top for this feature (date, what changed, PR link) in the feature's PR.
- `README.md` here: `Status:` of feature 1 is set by the workflow (`specced`, then `built`).

## Test plan

`src/opening.test.ts` (Vitest), replacing `src/demo/unfold.test.ts`:

- Duration and beats: `OPENING` as above; the "Ta" beat is where the plates start to fade in (0 at it, above 0 20 ms
  later), "da" is 400 ms after it and has 200 ms before the end; one version only (no `OPENINGS`, `frameAt` takes three arguments, `typedAt`
  one); `typedAt` at 0, just before and at each beat, at the end and past it, and below 0.
- End on the board: for `SOLVED` with `IDENTITY` and for a scrambled state with a rolled view
  (`rollTowards(IDENTITY, [1, 0, 0])`): 54 sticker shapes, each on `placements(view)[slot]` point for point, fill of
  its face colour (scrambled case: stickers of different faces get the board's colours, checked against the solved
  fill for the same face), plates 1, bodies opacity 0; and a later `ms` gives the same frame.
- Clamping: `ms` below 0 gives the first frame.
- No folded stickers: sampled every 20 ms across the opening (and both state/view cases), the convexity check, and
  from the overhead point on the winding and area check.
- Purity: `src/opening.ts` imports no `vue` / `flatcube/vue` (source scan).

## Acceptance criteria

- [ ] `src/opening.ts` exists with the exports above; `src/demo/unfold.ts` and `src/demo/unfold.test.ts` are gone;
      `UnfoldDemo.vue` imports from `../opening`.
- [ ] `npx vitest run src/opening.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] Manual: `npm run dev`, open `http://localhost:5173/?unfold`: the opening plays as before (spin, rise, lid, dive,
      morph; "Ta" as the morph starts, "da" 400 ms later), hands over to the live board without a jump, and Replay and
      Scramble still work.
- [ ] `docs/log.md` has its line.

## Changes

- 2026-12-07: Every load plays the full opening (Viktor: the short version didn't work visually), so the short
  version and the version argument go; see `04-short-opening.md`.
- 2026-12-07: Viktor: show "Cube" from the start in its final place, with the space for "Tada" held, and show "Ta"
  then "da" about 400 ms later in the last stage (where the thicker lines draw in), each letter appearing in place.
  The word is lower-case "cube" from the start (no capital C, no C → c drop); see `03-title-types-in.md`.
