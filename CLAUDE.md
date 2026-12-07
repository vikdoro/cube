# CLAUDE.md

Tadacube is a mobile-first web game that teaches the beginner method for the 3×3 cube through short practice drills on a flat, fanned-out board. It is public, for people learning to solve the cube and for freestyle cubing.

## Stack and layout

Vue 3 (Composition API) + TypeScript + Vite + Vitest, deployed as static assets on Cloudflare Workers. No router, no backend; progress lives in `localStorage`.

- `src/cube/`: the drills (`drills.ts` undo, `lily.ts`, `cross.ts`, `corners.ts`, `middle.ts`, `yellow.ts`, `edges.ts`), `lastCorners.ts` (the last step: its hint and the placing and twisting drills), `base.ts` (seeing the cube with another colour first) and `method.ts` (the steps as one path, for the hint and labels outside a drill), pure and stateless, each with a `.test.ts`.
- `src/composables/`: shared app state (`usePlayer`, `usePractice`, `useMethod`, `useSheets`, `useOpening`).
- `src/components/`: UI; sheets are built on `BottomSheet.vue`.
- `src/board.ts`, `src/storage.ts`, `src/text.ts`: the one board, saved progress, player-facing wording.
- `src/opening.ts`, `src/openingSkip.ts`: the opening's timeline and the input that skips it (state in `useOpening`, drawing in `CubeOpening.vue`).
- `flatcube` (cube model, notation, board geometry, `CubeBoard`): lives in the separate public repo vikdoro/flatcube, installed as an unpinned GitHub dependency (the lockfile pins the commit). Do not edit it here; see the README's "The engine" section. If `npm update` rewrites the lockfile URL to `git+ssh`, change it back to `git+https`.

## Commands

- Install: `npm install` (fetches the engine from its public GitHub repo over HTTPS; no credentials needed)
- Run: `npm run dev` (http://localhost:5173; add `?debug` to label stickers)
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
