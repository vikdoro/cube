# Title types in

Status: done

Milestone 1 "Opening", feature 3. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening" (the title decision). Feature 1 (`src/opening.ts`: `OPENING`,
`typedAt`) gives the beats; feature 2 (`useOpening`, `CubeOpening.vue`, the top bar's input block) plays them.

## Goal

While the opening plays, the top bar's title reads "cube" (lower case) in its final place, with the space "Tada" will
take held empty to its left, so "cube" never changes, letter or position. In the last stage of the animation (the
morph, where the dark plates fade in) "Ta" fades in in place, then "da" 400 ms later. (Changed 2026-12-07: each
letter used to open a gap and drop in, pushing "Cube" along, with "Ta" as the lid opened; and the word started as
"Cube", its C dropping to lower case as the T arrived. There is no capital C now.) When the opening
ends (or is finished early) the title is the usual "Tadacube" logo button, working as before. The logic that says
which letters show is pure TS so it can be tested without a DOM.

## Non-goals

- Reduced motion's "no opening" (feature 4).
- Skip by tap or key (feature 5). This feature only guarantees that whenever `useOpening` ends (naturally or by
  `finish()`), the title is plain "Tadacube" at once.
- Any change to `typedAt`, the frames, `CubeOpening.vue` or `App.vue`. (The beats in `OPENING` change with this
  feature's 2026-12-07 finding; their spec is `01-opening-timeline.md`.)
- Removing `src/demo/` (feature 6). `UnfoldDemo.vue` stays as it is.
- The drill status that replaces the title during a drill (no drill can exist during the opening).
- No new dependencies (no DOM test environment, no `@vue/test-utils`); no engine change.

## Behavior

1. **The title.** From the first render, while `useOpening().playing`, the title shows, at `ms` into the opening:
   "cube" (0 to before 5600), "Tacube" (5600, the start of the morph), "Tadacube" (6000 to the end). No other text
   ever shows. The word is always "cube", lower case: no capital C at any point (changed 2026-12-07: was "Cube" until
   the T arrived).
2. **Held space.** All four letters of "Tada" are laid out in the logo from the first render; the ones not shown yet
   are hidden (`visibility: hidden`, so they keep their width and kerning). "cube" therefore sits from the start
   exactly where it sits in the final logo, and its text and box never change.
3. **Appearing.** A letter fades in in place when its beat comes (opacity 0 → 1, 200 ms, ease-out): no width change,
   no movement, nothing pushed. "T" and "a" fade in together; "d" and "a" together 400 ms later. A letter animates
   once; letters already shown don't restart. The last fade ends before the opening ends (6000 + 200 < 6400).
   *(Changed 2026-12-07: was a 260 ms gap-and-drop per letter, on four beats.)*
3. *(Removed 2026-12-07: the short version, which started on "Tacube" with "Ta" not animated.)*
4. **After the opening.** As soon as `playing` is false (end of the timeline, or `finish()` at any time, including
   before `start`), the title is the logo reading "Tadacube", with the same markup as during the opening (the four
   letter spans, all shown, then the word) so nothing moves at the handover: no kerning change, no shift. It looks as
   on `main`, and a click starts over (asking first after more than two turns) as before. *(Changed 2026-12-07: was
   plain text with no spans, which shifted "adacube" by about 3 px at the end, the T–a kerning pair.)*
5. **Accessible name.** Throughout, the heading's and the logo button's accessible name is "Tadacube": during the
   opening the button carries `aria-label="Tadacube"` (hidden letters are not read out); after it, the button's own
   text gives the name (no `aria-label`, as before). The button keeps `aria-disabled="true"` while
   playing (feature 2).
6. **Reduced motion.** No opening (feature 4): the first render is the final logo. The fade is also off under
   `prefers-reduced-motion: reduce`. A skip (`finish()`) shows every letter at once, without a fade.
7. **Layout.** The logo's box (x, y, width, height) is the same from the first frame to after the end. The title row doesn't
   wrap (`white-space: nowrap` on the logo), and Scramble and Practice stay where they are (the `h1` keeps `flex: 1`).

## Design

### `src/opening.ts` (pure): `titleAt`

`letters` is still only the letters shown so far (the top bar lays out the rest hidden). Two changes: the beats
(`OPENING.beats` is `[5600, 5600, 6000, 6000]`, see `01-opening-timeline.md`; update the comment above `OPENING`:
"cube" from the start, "Ta" as the morph starts, "da" 400 ms later), and `word` is always `'cube'` (changed
2026-12-07: no C drop; drop the `n ? 'cube' : 'Cube'` choice and narrow the type and its doc comment).

```ts
export interface TitleLetter { char: string; key: number }
export interface Title { letters: readonly TitleLetter[]; word: 'cube' }
export function titleAt(ms: number): Title
```

- `n = typedAt(ms)` (so `ms` clamps as there); `letters` is the first `n` letters of "Tada", letter `i` being
  `{ char: 'Tada'[i], key: i }`; `word` is `'cube'` at every `ms`.
- Every letter animates in (changed 2026-12-07: a `types` flag per letter kept the short version's "Ta" still; with
  no short version it is always true, so it goes).
- Why `key` is the index: Vue keeps an existing span when a new one is added, so its CSS animation runs once only.
- Update the file's doc comment line about the title if it helps; keep `typedAt` as it is.

### `src/composables/useOpening.ts`

Already wired by the stub: `title: computed(() => titleAt(ms.value))` on `OpeningPlayer`. Nothing more.

### `src/components/TopBar.vue`

- Read `title` from `useOpening()` alongside `playing` (as now).
- The logo branch (`v-else`, no drill) becomes one markup for during and after the opening (changed 2026-12-07):

  ```vue
  <h1 v-else>
    <button class="logo" :aria-label="playing ? 'Tadacube' : undefined" :aria-disabled="playing || undefined" @click="onLogo">
      <span v-for="(c, i) in 'Tada'" :key="i" class="letter" :class="i < title.letters.length ? { types: playing } : 'unseen'">{{ c }}</span><span class="word">{{ title.word }}</span>
    </button>
  </h1>
  ```

  (Formatting free, class names as here: the tests look for `letter` and `unseen`; no whitespace text nodes between
  the spans, or a gap shows inside the word. After the opening `title` is all four letters and "cube", so the same
  markup reads "Tadacube"; `.types` goes once `playing` is false, which changes nothing visible as the fade is over,
  and a skip mid-opening shows the rest at once.)
- `.word` is a plain inline span, there so the headless check can measure "cube"'s box.
- Styles (scoped), replacing the gap-and-drop rules:
  - `.logo { white-space: nowrap; }` stays;
  - `.letter` is plain inline (no `display: inline-block`, no `vertical-align`): inline spans in the same font keep
    the text's shaping and kerning, so the layout is the plain word's;
  - `.unseen { visibility: hidden; }` (keeps its width);
  - `.types { animation: fade-in 200ms ease-out both; }`, `@keyframes fade-in { from { opacity: 0; } }`;
  - `@media (prefers-reduced-motion: reduce) { .types { animation: none; } }`;
  - the `type-in` keyframes and the old comment about gaps go; say why the letters are laid out hidden instead.
- `onLogo` and the other handlers are unchanged.

### Docs

- `docs/log.md`: one line at the top (date, what changed, PR link).
- This folder's `README.md`: the workflow sets feature 3's `Status:`.

## Test plan

No DOM tests (no environment for them); the logic is tested pure, the component by hand or headless.

- `src/opening.test.ts` ("the title as the opening plays"): the texts at and around each beat, below 0 and past the
  end; exactly the three titles ("cube", "Tacube", "Tadacube") in order across a 20 ms sweep; the letters at the end are `{ char, key }` only; keys
  equal the index at every sampled frame; letter count equals `typedAt` and the word is "cube" at every frame.
- `src/composables/useOpening.test.ts` ("the title", "which opening plays", "the app's opening at load"): `title`
  follows the clock ("cube" → "Tacube" → "Tadacube"); `finish()` mid-opening or before `start` gives "Tadacube"; a
  fresh opening reads "cube".
- `src/components/TopBar.test.ts` (SSR string, added 2026-12-07): at the start all four letters of "Tada" are laid out
  with `unseen`, text "Tadacube"; at the "Ta" beat T and a shown, d and a `unseen`, text "Tadacube", `aria-label`
  "Tadacube"; after `finish()` all four shown, text "Tadacube", no `aria-label` and no `aria-disabled`.
- Headless (Playwright) for what the unit tests can't see: below.

## Acceptance criteria

- [ ] `npx vitest run src/opening.test.ts src/composables/useOpening.test.ts src/components/TopBar.test.ts` passes
      without editing the tests.
- [ ] `npm test` and `npm run build` pass.
- [ ] `OPENING.beats`, the beats comment and `titleAt`'s `word` (always `'cube'`) changed in `src/opening.ts`;
      `TopBar.vue` as above; `useOpening.ts`,
      `CubeOpening.vue`, `App.vue` and `flatcube` untouched.
- [ ] Headless (Playwright, `npx vite --port <n>`, `http://localhost:<n>/`, fresh context, 390 px wide and 1280 px
      wide; CSS animations need real waits, a fake clock doesn't advance them):
  - visible text (letters whose `visibility` is not `hidden`, plus `.word`): at 0.3 s, 1 s and 5.3 s "cube" (lower
    case); at 5.8 s "Tacube"; after 6.5 s "Tadacube"; `.word`'s text is "cube" at every one of these;
  - `.word`'s `boundingBox()` (x, y, width, height) at 0.3 s, 5.3 s, 5.8 s, 6.2 s and 7 s are all equal (within
    0.5 px): "cube" never moves or changes;
  - `button.logo`'s `boundingBox()` (x, y, width, height) at 0.3 s, 5.8 s and 7 s are all equal (within 0.5 px): no
    shift at any point, the handover included;
  - at 7 s each `.letter` has computed `opacity` 1 and `visibility` visible; at 5.65 s the T's computed opacity is
    between 0 and 1 (it fades, it doesn't pop);
  - the accessibility tree shows a heading named "Tadacube" at 1 s, 5.8 s and after the end;
  - after a click at 2 s (skip), within a frame all four letters are visible and the logo box equals the 7 s one;
  - with `reducedMotion: 'reduce'` the first screenshot already reads "Tadacube" with the final logo box;
  - after the opening, clicking the logo starts over (after three turns it asks first), as before.

## Open questions (defaults chosen)

- Where the title logic lives: `titleAt` in `src/opening.ts` next to `typedAt` (pure, tested with the beats), exposed
  as `useOpening().title`, rather than a new file.
- One button throughout vs. a separate non-button heading during the opening: one `button.logo` throughout, with its
  content swapped at the end, so nothing in the row is re-created and its `aria-disabled` from feature 2 still applies.
- The accessible name during the opening comes from `aria-label` on the button, not the `h1` (the proof of concept
  put it on the `h1`, but here the button is the named element inside it); after the opening no `aria-label`, as before.
- Reduced motion before feature 4: letters appear on their beats without animation, as in the proof of concept.
- How a letter appears (2026-12-07): a 200 ms fade in place, no drop: a drop needs `inline-block`, which breaks the
  word's kerning and so shifts the layout; a fade works on plain inline spans.
- Beats as four entries, two per pair (`[5600, 5600, 6000, 6000]`), rather than two: `beats` keeps meaning "when each
  letter of Tada starts", so `typedAt`, `titleAt` and their callers stay as they are.
- *(Resolved 2026-12-07: the C → c drop at "Ta" is gone; the word is "cube" throughout, as Viktor wrote it.)*

## Changes

- 2026-12-07: Every load plays the full opening (Viktor: the short version didn't work visually), so the short
  version and the version argument go; see `04-short-opening.md`.
- 2026-12-07: Viktor: show "Cube" from the start in its final place, with the space for "Tada" held, and show "Ta"
  then "da" about 400 ms later in the last stage (where the thicker lines draw in), each letter appearing in place
  without pushing "Cube". The word is lower-case "cube" from the start and never changes ("don't shift 'cube'"): no
  capital C and no C → c drop as "Ta" arrives, which replaces plan.md's earlier decision.
