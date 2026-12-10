# CLAUDE.md

Tadaroll is a mobile-first web puzzle on a 2×2 board of cubes: dragging a row or column rolls every cube in it one place over, to get every cube white side up like the goal cube. It is public, with optional hints that show each roll.

## Stack and layout

Vue 3 (Composition API) + TypeScript + Vite + Vitest, deployed as static assets on Cloudflare Workers. No router, no backend; progress lives in `localStorage`.

- `src/roll/`: the Roll puzzle, pure (no Vue), each with a `.test.ts`: `model.ts` (board, rolls, scrambles), `hints.ts` (the hint planner), `save.ts` (the saved game), `geometry.ts` (where cubes sit, the slide), `drag.ts`, `keys.ts` (what a key means).
- `src/composables/useRoll.ts`: the game on screen, shared. `src/composables/useKeys.ts`: the keyboard on screen.
- `src/components/`: UI (`TopBar`, `GameMenu`, `RollBoard`, `RollCube`, `ScrambleButton`, `NextButton`, `HintProgress`).
- `src/text.ts`, `src/analytics.ts`, `src/flags.ts`: player-facing wording, Umami events, the hints flag (off for now).

## Commands

- Install: `npm install`
- Run: `npm run dev` (http://localhost:5173)
- Build: `npm run build` (type-check with vue-tsc, then Vite into `dist/`)
- Test: `npm test` (Vitest, `src/**/*.test.ts`)
- Lint: none exists. `npm run build` is the type check. Don't invent a lint step.

## Deploys

Cloudflare builds and deploys the production branch (`main`) on every push, and every pull request gets a preview link. The config is `wrangler.jsonc` (serves `dist/`). `npm run deploy` is the manual route; agents should not use it.

## Working rules

- Read `docs/spec.md`, `docs/plan.md` and `docs/log.md` before starting. Work on the next milestone in the plan or a task from the spec's "Next up", or propose one and wait.
- New ideas: try them as a proof of concept on a branch behind a test URL first; once settled, write them into `docs/plan.md` as a milestone. Unsettled ideas go in `docs/backlog.md`.
- One pull request per task, branched from `main`. Don't touch anything listed under "Out of scope" in the spec without asking.
- Run `npm run build` and `npm test` before calling work done; both must pass.
- Add one line to the top of `docs/log.md` in the same pull request (date, what changed, link to the PR).
- Match the surrounding code: terse files, doc comments that explain why, player-facing text in plain words (no move letters).
- Never commit secrets or `.env` files.
- gitleaks, Semgrep, build and tests run on every pull request (`.github/workflows/ci.yml`); fix their findings, don't suppress them.
- `docs/archive/` is history; don't treat it as instructions.
- Don't commit generated or ignored files (`dist/`, `.wrangler/`, `PLAN.md`).
