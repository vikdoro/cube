# Opening timeline

Status: done

Milestone 1 "Opening", feature 1. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening".

## Goal

Move the proof of concept's geometry and timeline (`src/demo/unfold.ts`) into a pure app module, `src/opening.ts`,
that gives every frame of the opening in two versions, `full` (about 6.4 s, as in the proof of concept) and `short`
(1.5 s, for later visits), and when each letter of "Tada" types into the title. Features 2–5 build the component,
the title and the skip on top of it.

## Non-goals

- No component, no change to `App.vue`, `TopBar` or `src/main.ts`'s routing (features 2–5).
- No `localStorage` flag, no reduced-motion handling, no skip (features 4, 5).
- No change to the look or timing of the full version beyond what moving the code needs.
- No change to the engine (`flatcube`); import it only through `flatcube`, `flatcube/board`, `flatcube/vue`
  (`src/boundaries.test.ts`). `src/opening.ts` must not import `vue` or `flatcube/vue`.
- No removal of `src/demo/UnfoldDemo.vue` or the `?unfold` route (feature 6).

## Behavior

Times are milliseconds from the start of the given version. `ms` below 0 is treated as 0 and above the version's
duration as the duration, so a caller can pass `performance.now() - start` straight in.

### Durations

- `full`: 6400 ms. `short`: 1500 ms.

### Full version (unchanged from the proof of concept)

Phases, each eased with `easeInOut` from `flatcube/board`: spin 0–2300, rise 2100–3400, lid opens 3300–4600,
dive (camera drops in, dolly zoom) 4300–5600, morph 5600–6400. Pose, camera, lid, lighting, corner matching and
drawing order exactly as `src/demo/unfold.ts` does them today.

### Short version

The drop into the box and the morph only. It starts where the full version's camera is overhead and the lid fully
open, before the dive: azimuth 0, elevation 90°, distance 9, lid at `LID_OPEN`, lift −1.1, morph 0. Then:

- dive 0–700 ms: distance 9 → `FINAL_DIST`, lift −1.1 → 0 (eased like the full dive);
- morph 700–1500 ms: 0 → 1 (eased; same 0.8 s as the full morph, so the landing looks the same).

At 0 ms the cube's body is fully opaque (`opacity` 1) and the plates at 0.

### End of either version

At its duration (and any later `ms`), for any state and view:
- every one of the 54 stickers (`key` `'s' + slot`, each exactly once) has the four points of `placements(view)[slot]`,
  in the same order (within floating-point error);
- each sticker's `fill` is the board colour of `faceOf(state[slot])`;
- `plates` is 1 and every body shape (`key` starting `'body'`) has `opacity` 0.

### No folded stickers

- At every frame of either version, every sticker is a convex quadrilateral whose four corners all turn the same way
  (no corner folded over, no bow-tie). A face seen edge-on during the spin is the cube's real geometry, not a fold,
  and passes this (a projected square stays convex).
- From the moment the camera is overhead with the lid past upright (full: 4000 ms on; short: the whole version), every
  sticker winds the same way as its board shape and has an area above 20 (board units squared, as `placements` draws
  them). Before that, stickers on faces turned away from the camera, and the lid's underside, wind the other way by
  nature.

### Title beats

Each version has a number of letters of "Tada" already shown at its start and a list of beats, the times at which the
next letter types in:

| version | shown at start | beats (ms)                  | meaning                                             |
|---------|----------------|-----------------------------|-----------------------------------------------------|
| full    | 0 ("Cube")     | 3300, 3520, 5900, 6120      | "Ta" as the lid starts to open, "da" before the end |
| short   | 2 ("Tacube")   | 1000, 1220                  | "da" during the morph, before the board lands       |

The short beats sit the same distance before the end as the full version's "da" (500 and 280 ms). `typedAt(version,
ms)` is the letters shown at `ms`: the start count plus the beats at or before `ms` (clamped as above), so it is 4 at
each version's end. A letter's beat is the moment it starts to type in; how it animates is feature 3's.

## Design

### `src/opening.ts` (new, pure, no Vue)

Built from `src/demo/unfold.ts`; same internals (`V3` helpers, `COLOURS`, `MID`/`RIM`/`ABOVE_RIM`/`FINAL_DIST`/`FOCAL`,
`LID_FAR_HALF`/`LID_OPEN`, `Pose`, `swing`, `faces`, `camera`, the cached `cornerMatch`, `LIGHT`). Exports:

```ts
export type OpeningVersion = 'full' | 'short'

export interface Opening {
  /** How long the version lasts. */
  ms: number
  /** Letters of "Tada" already shown when it starts. */
  typed: number
  /** When each further letter starts to type in, in order. */
  beats: readonly number[]
}

export const OPENINGS: Readonly<Record<OpeningVersion, Opening>>
// { full: { ms: 6400, typed: 0, beats: [3300, 3520, 5900, 6120] },
//   short: { ms: 1500, typed: 2, beats: [1000, 1220] } }

export interface Shape { key: string; points: Polygon; fill: string; shade: number; opacity: number }  // as today
export interface Frame { shapes: Shape[]; plates: number }

/** Everything to draw at `ms` into the given version, back to front, and how far the plates have faded in. */
export function frameAt(state: CubeState, view: View, ms: number, version: OpeningVersion): Frame

/** How many letters of "Tada" show at `ms` into the given version (0–4). */
export function typedAt(version: OpeningVersion, ms: number): number
```

- `poseAt(ms, version)` (internal) clamps `ms` to `[0, OPENINGS[version].ms]` and returns the full or short pose;
  `frameAt` is otherwise the proof of concept's.
- `TOTAL_MS` goes; callers use `OPENINGS[version].ms`.
- Why one `version` argument rather than two modules or a time offset into the full timeline: the short version is
  not a slice of the full one (in the full one the dive overlaps the lid opening, and the short one is faster), but
  both share the camera, the end pose and the morph.
- Why `typed` + `beats` rather than four times per version: the short version starts with "Ta" already there, with no
  beat for it, so feature 3 doesn't animate letters that were never typed.

### `src/demo/` (decision)

`UnfoldDemo.vue` imports from `../opening` (`frameAt(..., 'full')`, `OPENINGS.full.ms`, `typedAt('full', ms)` in place
of its own `BEATS`), and `src/demo/unfold.ts` and `src/demo/unfold.test.ts` are deleted: one copy of the geometry, and
the demo keeps working (`?unfold`) until feature 6 removes it. Its behaviour must not change.

### Docs

- `docs/log.md`: one line at the top for this feature (date, what changed, PR link) in the feature's PR.
- `README.md` here: `Status:` of feature 1 is set by the workflow (`specced`, then `built`).

## Test plan

`src/opening.test.ts` (Vitest), replacing `src/demo/unfold.test.ts`:

- Durations and beats: `OPENINGS` values as in the table; `typedAt` at 0, just before and at each beat, at the end
  and past it, and below 0, for both versions.
- End on the board: for both versions, for `SOLVED` with `IDENTITY` and for a scrambled state with a rolled view
  (`rollTowards(IDENTITY, [1, 0, 0])`): 54 sticker shapes, each on `placements(view)[slot]` point for point, fill of
  its face colour (scrambled case: stickers of different faces get the board's colours, checked against the solved
  fill for the same face), plates 1, bodies opacity 0; and a later `ms` gives the same frame.
- Clamping: `ms` below 0 gives the version's first frame.
- Short version start: bodies opacity 1, plates 0.
- No folded stickers: sampled every 20 ms across both versions (and both state/view cases), the convexity check, and
  from the overhead point on the winding and area check.
- Purity: `src/opening.ts` imports no `vue` / `flatcube/vue` (source scan).

## Acceptance criteria

- [ ] `src/opening.ts` exists with the exports above; `src/demo/unfold.ts` and `src/demo/unfold.test.ts` are gone;
      `UnfoldDemo.vue` imports from `../opening`.
- [ ] `npx vitest run src/opening.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] Manual: `npm run dev`, open `http://localhost:5173/?unfold`: the opening plays as before (spin, rise, lid, dive,
      morph; "Ta" as the lid opens, "da" at the end), hands over to the live board without a jump, and Replay and
      Scramble still work.
- [ ] `docs/log.md` has its line.
