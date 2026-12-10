# Tadaroll

A small puzzle on a 2×2 board of cubes, seen from above with their sides folded out. Drag a row or column to roll every
cube in it one place over; the one leaving an edge comes in at the other. The goal is every cube white side up and
turned like the goal cube. It replaced the app's first version, a cube-solving teacher, whose last version is the git tag `tadacube-3x3`.

Hints (off for now: one flag, `HINTS_ENABLED` in `src/flags.ts`, turns them back on with their switch in the menu) show an arrow on the roll to make, a Next button that makes it, and the routine's progress: a
dot per stage and the stage's name. A frame shows round the cubes a half or quarter spin changes, only in step 2;
"Whites on top" has none. The keyboard works too: arrows move an outline, Shift+arrow rolls, ⌘Z / Ctrl+Z steps back, N
makes the next hinted roll, Enter scrambles once solved, and Esc opens and closes the menu.

Vue 3 (Composition API) + TypeScript + Vite + Vitest, deployed as static assets on Cloudflare Workers. No backend; the
game and the Hints setting are saved in `localStorage`.

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # vitest
npm run build    # type-check + dist/
npm run deploy   # build + wrangler deploy
```

Cloudflare builds and deploys `main` on every push and gives each pull request a preview link. The Cloudflare project is
still named `cube` (renaming it is in the backlog). Analytics are Umami events, sent by production builds with
`VITE_UMAMI_WEBSITE_ID` only; see `docs/analytics.md`.

## Code layout

| Where | What |
| --- | --- |
| `src/roll/model.ts` | The board: cubes, the eight rolls, scrambles, solved check, stepping back |
| `src/roll/hints.ts` | The hint planner: whites on top, then half and quarter spins |
| `src/roll/save.ts` | The saved game and Hints setting in `localStorage` |
| `src/roll/geometry.ts` | Where cubes sit, the colour of each side, the slide, the arrow and frame |
| `src/roll/drag.ts` | A drag as data: the line it took and the rolls it makes |
| `src/roll/keys.ts` | The keyboard: what a key means, where the outline goes |
| `src/composables/useRoll.ts` | The game on screen, shared: rolls, hint, saving, scramble |
| `src/composables/useKeys.ts` | The keyboard on screen: the outline and what each key does |
| `src/components/RollBoard.vue`, `RollCube.vue` | The board and one cube |
| `src/components/TopBar.vue` | The logo cube and the title |
| `src/components/GameMenu.vue` | The handle at the bottom and the menu it opens |
| `src/components/ScrambleButton.vue`, `NextButton.vue`, `HintProgress.vue` | Scramble, Next, the hint's progress |
| `src/App.vue`, `src/main.ts` | The one screen, and its start |
| `src/text.ts`, `src/analytics.ts`, `src/flags.ts` | Player-facing wording, Umami events, the hints flag (off for now) |

`src/roll/` is pure (no Vue), and every module has a `.test.ts` next to it. `prototypes/roll/index.html` is the
reference the game was ported from.

## Docs

- `docs/spec.md`: what the app does today.
- `docs/plan.md`: the milestones.
- `docs/milestones/`: each milestone's features and specs.
- `docs/backlog.md`: ideas not yet settled.
- `docs/log.md`: what changed, newest first.
- `docs/analytics.md`: the Umami events.
