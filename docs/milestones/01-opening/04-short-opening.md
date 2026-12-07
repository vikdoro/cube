# Short opening after the first visit

Status: done

Milestone 1 "Opening", feature 4. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening". Feature 1 (`src/opening.ts`) gives both versions' timelines and
titles; feature 2 (`useOpening`, `CubeOpening.vue`) plays one; feature 3 types the title.

## Goal

The first visit plays the full opening (about 6.4 s); once it has been seen, later visits play the short one (about
1.5 s). Whether it has been seen is remembered in `localStorage`, and only once the opening ends, so leaving halfway
means the full one again next time. With `prefers-reduced-motion: reduce` there is no opening: the board and
"Tadacube" are there from the first render and take input at once. Blocked storage never breaks the app.

## Non-goals

- Skip by tap or key (feature 5). This feature only makes sure that `finish()` after `start` counts as seen, so the
  skip gets that for free.
- Any change to the timelines, beats, `frameAt`, `titleAt` (`src/opening.ts`), the title's look, or the input block.
- Reacting to reduced motion being switched on or off during a visit: it is read once, at load.
- Replaying the opening, a setting to see it again, or analytics for it.
- Removing `src/demo/` (feature 6); `docs/spec.md` (feature 6).
- No new dependencies (no DOM test environment), no engine change.

## Behavior

1. **First visit** (no saved flag): the full version plays, as today.
2. **Seen**: once a started opening reaches its end (the last tick, or `finish()` after `start`), the flag is saved,
   once per page load. Closing or reloading the page before the end saves nothing, so the next load plays the full
   version again.
3. **Later visits** (flag saved): the short version plays: the drop into the box and the morph, the title starting on
   "Tacube" with "da" typing in (features 1 and 3 already do this given `'short'`). The short version's end saves the
   flag again (harmless; one rule).
4. **Storage blocked** (every `localStorage` access throws, or there is none): reads as not seen, so the full version
   plays; saving fails silently; no error reaches the console or stops the opening ending. Any unexpected value
   stored under the key also reads as not seen.
5. **Reduced motion** (`prefers-reduced-motion: reduce` at load, seen or not): no opening. From the first render the
   board is visible and live (no `.waiting`, no `inert`, no overlay `svg`), the top bar shows the plain "Tadacube"
   logo button, and the board, keyboard, logo, Scramble and Practice take input at once. Nothing is saved (nothing was
   seen: someone who later turns reduced motion off gets the full opening once). This replaces the "until feature 4"
   placeholders in specs 02 (plays full anyway) and 03 (letters without animation).
6. Unchanged: once per page load, not on start over or a drill; the input block while it plays.

## Design

### `src/storage.ts`

Stubs are in place; implement them with the file's private `read`/`write` (which already survive blocked storage).

```ts
export const loadOpeningSeen = (): boolean   // read('opening') is an object whose `seen` is exactly true
export const saveOpeningSeen = (): void      // write('opening', { seen: true })
```

- Its own key `opening`, value `{ "seen": true }`, not inside `PracticeMemory`: it is not practice, and
  `savePractice` merges and rewrites that object on every drill, so keeping them apart means neither can clobber the
  other. An object rather than a bare `true` leaves room (e.g. a version) without a new key.
- `read` returns `null` when `localStorage` is missing, throws, or holds bad JSON; check with
  `(v as { seen?: unknown } | null)?.seen === true` or equivalent (arrays, `true`, `{ seen: "yes" }` are all false).

### `src/composables/useOpening.ts`

The `OpeningSetup` type and a `chooseOpening` stub are in place; `createOpening` takes the setup but ignores it.

```ts
export interface OpeningSetup { seen: boolean; reducedMotion: boolean; markSeen: () => void }
export function chooseOpening(seen: boolean, reducedMotion: boolean): OpeningVersion | null
export function createOpening(setup: Partial<OpeningSetup> = {}): OpeningPlayer
```

- `chooseOpening`: `null` with reduced motion, else `'short'` if seen, else `'full'`.
- `createOpening(setup)`: defaults `seen: false`, `reducedMotion: false`, `markSeen: () => {}`, so every existing test
  and call behaves as before.
  - `version` starts as the chosen version (`'full'` when none).
  - With none chosen, it is over at creation, exactly as `finish()` before `start` is today (`ms` at the end, `playing`
    false, `typed` 4, title "Tadacube"; later `start`/`tick` do nothing), and `markSeen` is not called. Deciding at
    creation, not in `onMounted`, means the very first render already has the live board and the plain logo, with no
    one-frame flash of the overlay or "Cube".
  - `markSeen` is called once, at the moment a **started** opening ends: in `tick` when it reaches the end, and in
    `finish()` when `start` has been called and it has not ended yet. Not for `finish()` before `start`. Keep one
    private `end()` used by both so feature 5's skip (which calls `finish()`) counts as seen without more work.
    Call it inside a `try`/`catch` (or after setting `ended`) so a throwing `markSeen` can't leave the opening playing.
  - Track "started" separately from `began` (which `finish()` also sets today) so the "before start" case is clear.
- `useOpening()`'s shared instance becomes
  `createOpening({ seen: loadOpeningSeen(), reducedMotion: prefersReducedMotion(), markSeen: saveOpeningSeen })`,
  `prefersReducedMotion` from `flatcube/board` (it guards a missing `matchMedia`; `loadOpeningSeen` guards a missing
  `localStorage`, so importing this module under Vitest's node environment stays safe).
- Update the `OpeningPlayer` doc comments that say "'full' until `start` says otherwise" and "(reduced motion, skip:
  features 4 and 5)" to match.

### `src/components/CubeOpening.vue`

- `onMounted`: `opening.start(opening.version.value, performance.now())` in place of `'full'`; drop the "feature 4
  will choose the version here" comment. Under reduced motion `playing` is already false, so `start` does nothing and
  no frame loop runs. Nothing else changes.

### `src/components/TopBar.vue`

- No change needed. The `@media (prefers-reduced-motion: reduce) { .types { animation: none } }` rule stays (harmless;
  covers reduced motion switched on mid-opening).

### Docs

- `docs/log.md`: one line at the top (date, what changed, PR link).
- This folder's `README.md`: the workflow sets feature 4's `Status:`. Specs 02 and 03 are done; leave them.

## Test plan

Vitest, node environment, no DOM; no `node:*` imports, so neither file needs an `exclude` in `tsconfig.app.json`.

- `src/storage.test.ts` (new; `vi.stubGlobal('localStorage', …)` with an in-memory, a throwing and an `undefined`
  storage): not seen at first, seen after saving; own key `opening` = `{ seen: true }`, practice memory untouched;
  blocked and missing storage read false and saving doesn't throw; junk values under the key read false.
- `src/composables/useOpening.test.ts` (appended): `chooseOpening` for all four inputs; `createOpening({ seen })`
  starts on the right version (short shows "Tacube"); reduced motion is over from creation (not playing, typed 4,
  "Tadacube", later `start`/`tick` ignored); `markSeen` not called 1 ms before the end, called once at the end, once
  only across later ticks/finish/start, called by `finish()` mid-opening, called at the short version's end, not called
  under reduced motion or for `finish()` before `start`; a throwing `markSeen` doesn't stop the end.
- The component wiring is checked headless (below).

## Acceptance criteria

- [ ] `npx vitest run src/storage.test.ts src/composables/useOpening.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] Only `src/storage.ts`, `src/composables/useOpening.ts`, `src/components/CubeOpening.vue` (the one `start` line
      and comment) and `docs/log.md` change outside the tests; `src/opening.ts`, `TopBar.vue`, `App.vue`, `src/demo/`
      and `flatcube` untouched.
- [ ] Headless (Playwright, `npm run dev`, `http://localhost:5173/`, 390 px wide; real waits, not a fake clock):
  - fresh context (empty storage): title "Cube" at 1 s, the overlay `svg.opening` present at 3 s, gone and the title
    "Tadacube" after 6.6 s; then `localStorage.getItem('opening')` is `'{"seen":true}'`;
  - fresh context, reload at 3 s (mid-opening): `localStorage.getItem('opening')` is `null` and the full opening plays
    again (title "Cube" at 1 s);
  - context seeded with `opening` = `{"seen":true}`: title "Tacube" at 0.3 s, "Tadacube" and no overlay by 1.8 s, and
    a drag on the board turns it at 2 s;
  - storage blocked (an init script that makes `localStorage` getters/`getItem`/`setItem` throw): the full opening
    plays and ends, no page errors or console errors;
  - `reducedMotion: 'reduce'` (with and without the seeded flag): at the first screenshot (≤ 100 ms) no `svg.opening`,
    the board is visible, the title is the plain `button.logo` "Tadacube"; an arrow key or a drag at 200 ms works and
    Practice opens its sheet; `localStorage.getItem('opening')` stays as it was;
  - `http://localhost:5173/?unfold` behaves as before.
- [ ] `docs/log.md` has its line.

## Open questions (defaults chosen)

- Reduced motion saves nothing: nothing was seen, so someone who turns reduced motion off later gets the full opening
  once.
- Storage key and shape: its own `opening` key holding `{ seen: true }`, not a flag inside `PracticeMemory` (the
  milestone says "like the drills' intro seen flags"; same mechanism, separate key, so the two can't overwrite each
  other).
- The short version's end saves the flag again: simpler than a special case, and writing the same value is harmless.
- The choice is made when the shared state is created (module load), not in `CubeOpening`'s `onMounted`, so reduced
  motion never shows a frame of the overlay or "Cube".
- Reduced motion is read once at load; a change mid-visit is ignored.
