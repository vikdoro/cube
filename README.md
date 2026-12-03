# Cube

An interactive 3×3 cube played on a flat, fanned-out board: one face in the
middle with all four sides fanned around it, three rows deep, and the far face
hanging open above like a lid. Drag a sticker to turn its row or ring; tap any
side to roll the cube so that side is in the middle.

**Practice** scrambles the cube by 1–5 turns for you to turn back ("Undo N
moves"), so every puzzle ends with a solved cube. Three more drills build the
white face, the first layer of the beginner method: the white lily (the four
white edges round the yellow centre), the white cross (the petals dropped onto
the white face, each on the side of its own colour) and the white corners
(put in round the cross with a four-turn trigger). After that, the middle layer
drill puts the four middle edges in with an eight-turn sequence, and four more
finish the cube: the yellow cross, the yellow edges, the yellow corners put in
place, and the corners twisted until it is solved. The guided course (the
beginner method taught backwards) is parked on the `learning-full` branch.

Vue 3 (Composition API) + TypeScript + Vite, deployed as static assets on
Cloudflare Workers.

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # vitest: drills, app state and the engine boundary
npm run build    # type-check + dist/
npm run deploy   # build + wrangler deploy
```

## The engine

The cube itself (model, notation, the board and its Vue component) is
`flatcube`, which lives in its own public repo,
[vikdoro/flatcube](https://github.com/vikdoro/flatcube). The app
installs it as an unpinned GitHub dependency,
`"flatcube": "github:vikdoro/flatcube"`, so it follows the engine's default
branch; the lockfile pins whichever commit was last installed. `npm install`
fetches it over HTTPS, so no credentials are needed. The package ships
TypeScript source, which Vite compiles into the app's bundle, so a deploy
carries whichever engine commit the lockfile holds. `src/boundaries.test.ts`
checks that the installed engine holds no app code and that the app imports it
only through its entry points.

To pick up an engine change:

1. Commit and push in the engine repo (`~/dev/flatcube`).
2. Here, run `npm update flatcube` to move the lockfile to the new commit, check
   that `package-lock.json` still says `git+https` (npm writes `git+ssh`; change
   it back), then run the tests and `npm run deploy`.

To work on both at once without tagging each change, run
`npm link ../flatcube` here. A plain `npm install` brings back the
locked version.

Add `?debug` to the URL (e.g. http://localhost:5173/?debug) to label every
sticker with the place it starts on, so the labels travel with the turns and
show which way each one went. A place is named by its face's board name and a
number, 1–9 in reading order as the face is seen from inside the cube, held as
at the start (U1–U9 on the lid, D1–D9 in the middle, and so on). Each side is read with its rim up, so the row along
the rim is 1 2 3 (F1 F2 F3 along the bottom of the board); the lid is read
with its hinge up (U1 U2 U3 along it); the middle is read with the far side
up, so its top row reads D3 D2 D1.

## Code layout

| Folder | What lives there |
| --- | --- |
| `flatcube` | The open engine, installed from [vikdoro/flatcube](https://github.com/vikdoro/flatcube) (see its README). `src/model.ts`: slots, moves as permutations, solved check. `src/view.ts`: how the cube is held on the board, rolling it, board-relative move names. `src/notation.ts`, `src/facelets.ts`, `src/cube.ts`: standard notation, solver facelets, a headless cube. `src/board/`: the flat board, pure geometry. `src/vue/`: `createBoard` (the cube, its turn queue and animation clock), `CubeBoard` (SVG + dragging) and the keyboard. |
| `src/cube/` | The drills, pure and stateless. `drills.ts`: building and hinting the undo puzzles. `lily.ts`, `cross.ts`, `corners.ts`, `middle.ts`, `yellow.ts`, `edges.ts` and `lastCorners.ts`: the drills from the white lily to the twisted corners, their goals, hints and puzzles. |
| `src/board.ts` | The app's one board, made with `createBoard`. |
| `src/composables/` | App state, one shared instance each. `usePlayer`: the player's turns and undo. `usePractice`: the drill in progress. `useSheets`: which bottom sheet is open. |
| `src/components/` | The UI: `TopBar` (which shows the drill in progress), `UndoButton` and `HintButton` under the board, and the sheets built on `BottomSheet` (`PracticeSheet`, `DrillIntroSheet`, `DrillDoneSheet`). |

Moves are named by where their face sits on the board, not by the cube's own
faces, as if looking down into the cube from above: the middle is always D, the
lid U, the far side B and the near side F. Every face is seen from inside the
cube, so a turn that looks clockwise on the board gets a prime.

Solved and held as at the start, the board is a standard cube:

| Board place | Face | Colour |
| --- | --- | --- |
| Lid | U | white |
| Middle | D | yellow |
| Near side (bottom of the screen) | F | green |
| Far side (top of the screen) | B | blue |
| Right side | R | red |
| Left side | L | orange |
