# Remove the test page

Status: done

Milestone 1 "Opening", feature 6. The feature list and its settled decisions are in `README.md` next to this file;
the plan is `docs/plan.md`, section "1. Opening". Features 1–5 built the opening into the app (`src/opening.ts`,
`src/openingSkip.ts`, `src/composables/useOpening.ts`, `src/components/CubeOpening.vue`); the proof of concept's page,
`src/demo/UnfoldDemo.vue` behind `?unfold`, is no longer needed.

## Goal

Delete the proof of concept and its `?unfold` route so the app has one entry, and bring the docs up to date: the
opening is a current feature, milestone 1 is done, and nothing sends an agent looking for `src/demo/`.

## Non-goals

- Any change to the opening itself (`src/opening.ts`, `src/openingSkip.ts`, `useOpening.ts`, `CubeOpening.vue`,
  `TopBar.vue`, `App.vue`) or to `flatcube`.
- Rewriting the done specs 01–05 in this folder: they are history and keep their text (their `src/demo/` mentions
  describe the branch as it was then).
- Moving milestone docs to `docs/archive/`, or starting milestone 2.
- Analytics changes beyond `main.ts` going back to always starting it.

## Behavior

1. **One entry.** `src/main.ts` is exactly `origin/main`'s version (note: the local `main` branch is stale; compare
   with `git show origin/main:src/main.ts`):
   ```ts
   import { createApp } from 'vue'
   import App from './App.vue'
   import './style.css'
   import { startAnalytics } from './analytics'

   startAnalytics()
   createApp(App).mount('#app')
   ```
   `?unfold` is an ignored query parameter: the app opens as at `/`, opening included, and analytics start as usual
   (in a production build with the website id set).
2. **No test page.** `src/demo/` is deleted (it holds only `UnfoldDemo.vue`). Nothing in `src/` imports from a
   `demo` path.
3. **Docs** (plain style, as the files are written now):
   - `docs/spec.md`, "Current features": a new bullet near the top (after the board's controls is fine), e.g.
     "- An opening on load: a solid cube spins, its lid opens and it unfolds into the board while "Tada" types in
     front of "Cube" in the title. The full version (about 6 s) plays on the first visit, a short one (about 1.5 s)
     after that; a tap, click or key skips it, and with reduced motion there is none. The board and buttons wait
     until it ends." Also add "the opening" to the unit-test bullet's list of what is tested, and set its numbers
     to the real `npm test` result after this change (expected: 17 files, 175 tests; use what the run says).
     The intro-seen bullet may mention that the opening's "seen" flag is remembered too.
   - `docs/spec.md`, "Next up": replace "the next is milestone 1, the opening animation" with a general pointer,
     e.g. "Milestones to build are in `docs/plan.md`." Leave the numbered list as is.
   - `docs/spec.md`, "Out of scope": keep the title note accurate: the title typing itself in during the opening is
     now built (e.g. "The title typing itself in during the opening (milestone 1) is approved and built."). Don't
     loosen the rest of the item.
   - `docs/plan.md`, "1. Opening": `Status: done`. Replace the "**Proof of concept**" paragraph with history that
     names no `src/demo` path, e.g. "**Proof of concept**: tried on the `unfold-poc` branch behind `?unfold`, then
     built into the app and removed; the code is `src/opening.ts` (timeline), `src/openingSkip.ts` (skip input),
     `src/composables/useOpening.ts` (state) and `src/components/CubeOpening.vue` (drawing). Features and decisions:
     `docs/milestones/01-opening/`." Drop the "Open for `/milestone-features`" list (all three were settled in the
     milestone README's Decisions; say so in one line pointing there, or just remove it). Keep "What happens" and
     "Decided" as they are. Line 8's "(`?unfold`, say)" may stay (it is an example of a test URL) or become
     "(as `?unfold` was for the opening)".
   - `docs/milestones/01-opening/README.md`: line 3's "The proof of concept is `src/demo/` (`?unfold`), already on
     this branch" becomes past tense ("was … and feature 6 removed it"). Feature 6's `Status:` is left to the
     check step (it stays `specced` here; the executor sets `built`).
   - `CLAUDE.md`: in the layout list, mention the opening tersely, e.g. extend the `src/board.ts` … line or add
     "- `src/opening.ts`, `src/openingSkip.ts`: the opening's timeline and the input that skips it (state in
     `useOpening`, drawing in `CubeOpening.vue`)." and add `useOpening` to the composables list. Nothing else in
     `CLAUDE.md` changes.
   - `docs/log.md`: fold the five "2026-12-07 … PR #TBD" lines into **one** line for the milestone, since the whole
     branch is one pull request, e.g. "- 2026-12-07: Added the opening: a cube spins, opens and unfolds into the
     board while "Tada" types into the title; full on the first visit, short after, skipped by a tap or key, none
     with reduced motion; removed the `?unfold` test page ([PR #TBD](https://github.com/vikdoro/cube/pulls))". It sits
     at the top, above the 2026-12-03 lines.

## Design

- Delete: `src/demo/UnfoldDemo.vue` (and the folder).
- Edit: `src/main.ts`, `docs/spec.md`, `docs/plan.md`, `docs/log.md`, `docs/milestones/01-opening/README.md`,
  `CLAUDE.md`, as above.
- `tsconfig.app.json` needs no change (`src/boundaries.test.ts` is already excluded).
- Decision: one log line for the milestone, not five, because the repo rule is one line per pull request and this
  branch merges as one PR; the PR number is filled in once it exists (as before, "Link the log line to PR #n").
- Decision: the done specs 01–05 keep their `src/demo/` mentions; they are dated history and say "feature 6"
  removes it, so they don't mislead.

## Test plan

In `src/boundaries.test.ts`, "the app" (already written, failing now):
- "has no test page left from the opening proof of concept": `src/demo` doesn't exist, no `src/` source imports a
  `demo` path, and `src/main.ts` doesn't mention `unfold`.
- "sends no one looking for the test page": `CLAUDE.md`, `docs/spec.md` and `docs/plan.md` don't mention
  `src/demo` or `UnfoldDemo`.

Everything else is the existing suite plus the build.

## Acceptance criteria

- [ ] `npm test` passes (17 files, 175 tests expected), including the two tests above unchanged. `src/cube/method.test.ts`
      can hit its 5 s timeout on a heavily loaded machine; that is pre-existing, rerun if it alone fails.
- [ ] `npm run build` passes.
- [ ] `git status` shows only: `src/demo/UnfoldDemo.vue` deleted; `src/main.ts`, `docs/spec.md`, `docs/plan.md`,
      `docs/log.md`, `docs/milestones/01-opening/README.md`, `CLAUDE.md` modified (plus this spec and the test file
      from the design step).
- [ ] `git diff origin/main -- src/main.ts` is empty.
- [ ] `grep -rn "src/demo\|UnfoldDemo" --exclude-dir=node_modules --exclude-dir=archive --exclude-dir=.git
      --exclude-dir=dist .` hits only `docs/milestones/01-opening/0[1-6]-*.md` and the README's past-tense line.
- [ ] Headless: `npx vite --port 5179 --strictPort`, open `http://localhost:5179/?unfold` with Playwright (from
      `/private/tmp/claude-501/-Users-viktordorozsmai-dev-cube/7f0f3a41-c4dd-4c96-93f3-40cf4152260d/scratchpad/shots/pw`,
      fresh context so storage is empty): an `svg.opening` is present soon after load, and after ~7 s it is gone,
      `button.logo` reads "Tadacube" and the Practice button is there; no console errors. Stop the server after; leave
      port 5180 alone.
- [ ] `docs/milestones/01-opening/README.md` feature 6 `Status: built`.
