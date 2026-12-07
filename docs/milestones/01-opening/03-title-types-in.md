# Title types in

Status: done

Milestone 1 "Opening", feature 3. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening" (the title decision). Feature 1 (`src/opening.ts`: `OPENINGS`,
`typedAt`) gives the beats; feature 2 (`useOpening`, `CubeOpening.vue`, the top bar's input block) plays them.

## Goal

While the opening plays, the top bar's title reads "Cube" and "Tada" types in front of it letter by letter on the
timeline's beats, each letter opening a gap and dropping in, the C going lower case as the T arrives. When the opening
ends (or is finished early) the title is the usual "Tadacube" logo button, working as before. The logic that says
which letters show, and which of them animate, is pure TS so it can be tested without a DOM.

## Non-goals

- Choosing full or short, the "seen" flag, reduced motion's "no opening" (feature 4). This feature still always plays
  `full`; the short version only has to come out right when feature 4 starts it.
- Skip by tap or key (feature 5). This feature only guarantees that whenever `useOpening` ends (naturally or by
  `finish()`), the title is plain "Tadacube" at once.
- Any change to the beats, `typedAt`, `OPENINGS`, the frames, `CubeOpening.vue` or `App.vue`.
- Removing `src/demo/` (feature 6). `UnfoldDemo.vue` stays as it is.
- The drill status that replaces the title during a drill (no drill can exist during the opening).
- No new dependencies (no DOM test environment, no `@vue/test-utils`); no engine change.

## Behavior

1. **Full version.** From the first render, while `useOpening().playing`, the title shows, at `ms` into the opening:
   "Cube" (0 to before 3300), "Tcube" (3300), "Tacube" (3520), "Tadcube" (5900), "Tadacube" (6120 to the end).
   No other text ever shows. "Cube" has a capital C only while no letter of "Tada" shows.
2. **Typing in.** Each letter of "Tada" that arrives during the version animates in as in the proof of concept: it
   opens a gap (max-width 0 → 1em) and drops into it (translateY −0.4em → 0, opacity 0 → 1), pushing "cube" along,
   in 260 ms with `cubic-bezier(.2, .8, .3, 1)`. A letter animates once, when it first appears; letters already shown
   don't restart when another arrives. The last beat of either version ends its animation before the opening ends
   (full 6120 + 260 < 6400; short 1220 + 260 < 1500), so the handover to the plain logo does not cut it.
3. **Short version (for feature 4).** It starts on "Tacube": the "T" and "a" show at once, with no animation; only
   "d" (1000) and "a" (1220) type in.
4. **After the opening.** As soon as `playing` is false (end of the timeline, or `finish()` at any time, including
   before `start`), the title is exactly today's logo: `<h1><button class="logo">Tadacube</button></h1>`, plain text,
   no letter spans, same look, and a click starts over (asking first after more than two turns) as before.
5. **Accessible name.** Throughout, the heading's and the logo button's accessible name is "Tadacube": during the
   opening the button carries `aria-label="Tadacube"` (the half-typed letters are not read out); after it, the
   button's own text gives the name (no `aria-label`, as before). The button keeps `aria-disabled="true"` while
   playing (feature 2).
6. **Reduced motion.** With `prefers-reduced-motion: reduce` the letters appear on their beats without animation
   (until feature 4 removes the opening entirely in that case).
7. **Layout.** The title row doesn't change height or wrap while letters type in (`white-space: nowrap` on the logo),
   and Scramble and Practice stay where they are (the `h1` keeps `flex: 1`).

## Design

### `src/opening.ts` (pure): `titleAt`

The types and a throwing stub are already in place; implement the function.

```ts
export interface TitleLetter { char: string; key: number; types: boolean }
export interface Title { letters: readonly TitleLetter[]; word: 'Cube' | 'cube' }
export function titleAt(version: OpeningVersion, ms: number): Title
```

- `n = typedAt(version, ms)` (so `ms` clamps as there); `letters` is the first `n` letters of "Tada", letter `i` being
  `{ char: 'Tada'[i], key: i, types: i >= OPENINGS[version].typed }`; `word` is `'Cube'` when `n` is 0, else `'cube'`.
- Why `types` per letter: in the short version "Ta" is there from the start and must not animate, while "da" must.
  The component puts the animation class only on `types` letters.
- Why `key` is the index: Vue keeps an existing span when a new one is added, so its CSS animation runs once only.
- Update the file's doc comment line about the title if it helps; keep `typedAt` as it is.

### `src/composables/useOpening.ts`

Already wired by the stub: `title: computed(() => titleAt(version.value, ms.value))` on `OpeningPlayer`. Nothing more.

### `src/components/TopBar.vue`

- Read `title` from `useOpening()` alongside `playing`.
- The logo branch (`v-else`, no drill) becomes:

  ```vue
  <h1 v-else>
    <button class="logo" :aria-label="playing ? 'Tadacube' : undefined" :aria-disabled="playing || undefined" @click="onLogo">
      <template v-if="playing"><span v-for="l in title.letters" :key="l.key" :class="{ letter: true, types: l.types }">{{ l.char }}</span>{{ title.word }}</template>
      <template v-else>Tadacube</template>
    </button>
  </h1>
  ```

  (Formatting free; no whitespace text nodes between the spans and the word, or a gap shows inside the word.)
- Styles (scoped), from `src/demo/UnfoldDemo.vue`:
  - `.logo { white-space: nowrap; }` added to the existing rule;
  - `.letter { display: inline-block; vertical-align: bottom; }`;
  - `.types { animation: type-in 260ms cubic-bezier(.2, .8, .3, 1) both; }`;
  - `@keyframes type-in { from { max-width: 0; opacity: 0; transform: translateY(-0.4em); } to { max-width: 1em; opacity: 1; transform: none; } }`;
  - `@media (prefers-reduced-motion: reduce) { .types { animation: none; } }`.
- Check `vertical-align: bottom` keeps the letters on the word's baseline at 26px/700 in the app's font; if not, use
  `baseline` (the proof of concept's `h1` has no button around it).
- `onLogo` and the other handlers are unchanged.

### Docs

- `docs/log.md`: one line at the top (date, what changed, PR link).
- This folder's `README.md`: the workflow sets feature 3's `Status:`.

## Test plan

No DOM tests (no environment for them); the logic is tested pure, the component by hand or headless.

- `src/opening.test.ts` ("the title as the opening plays"): the full version's texts at and around each beat, below 0
  and past the end; exactly the five titles in order across a 20 ms sweep; every letter `types` in the full version;
  the short version starts on "Tacube" with "Ta" not typing and "da" typing; keys equal the index and `types` is
  `index >= OPENINGS[v].typed` at every sampled frame of both versions; letter count equals `typedAt` and "Cube" only
  with no letters.
- `src/composables/useOpening.test.ts` ("the title"): `title` follows the clock ("Cube" → "Tacube" → "Tadacube"); a
  short start shows "Tacube" with no typing letters; `finish()` mid-opening or before `start` gives "Tadacube".

## Acceptance criteria

- [ ] `npx vitest run src/opening.test.ts src/composables/useOpening.test.ts` passes without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `titleAt` implemented in `src/opening.ts`; `TopBar.vue` as above; `useOpening.ts`, `CubeOpening.vue`,
      `App.vue`, `src/demo/` and `flatcube` otherwise untouched.
- [ ] Manual or headless (Playwright, `npm run dev`, `http://localhost:5173/`, phone width 390 px and desktop; CSS
      animations need real waits, a fake clock doesn't advance them):
  - at about 1 s the title reads "Cube"; at 3.4 s "Tcube"; at 4 s "Tacube"; at 6 s "Tadcube"; after 6.5 s "Tadacube",
    with each letter visibly dropping in and pushing "cube" right, and the title row not moving vertically;
  - after the opening, the `h1` contains just a `button.logo` with text "Tadacube" and no spans, looking as on `main`;
    clicking it starts over (after three turns it asks first), as before;
  - the accessibility tree shows a heading named "Tadacube" at 1 s, 4 s and after the end;
  - with reduced motion emulated, letters appear without animation on their beats;
  - `http://localhost:5173/?unfold` behaves as before.
- [ ] `docs/log.md` has its line.

## Open questions (defaults chosen)

- Where the title logic lives: `titleAt` in `src/opening.ts` next to `typedAt` (pure, tested with the beats), exposed
  as `useOpening().title`, rather than a new file.
- One button throughout vs. a separate non-button heading during the opening: one `button.logo` throughout, with its
  content swapped at the end, so nothing in the row is re-created and its `aria-disabled` from feature 2 still applies.
- The accessible name during the opening comes from `aria-label` on the button, not the `h1` (the proof of concept
  put it on the `h1`, but here the button is the named element inside it); after the opening no `aria-label`, as before.
- Reduced motion before feature 4: letters appear on their beats without animation, as in the proof of concept.
- `vertical-align: bottom` vs `baseline` for the letters: try the proof of concept's `bottom`, switch if the letters
  sit off the baseline inside the button.
