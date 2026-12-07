<script setup lang="ts">
// Test page (?unfold): the cube opening up into the board. The animation is drawn over the real board, in the same
// box, and hands over to it when done; the board is then live, so a turn or two shows the board is the same cube.
import { applyMoves, FACES, SOLVED, type Move } from 'flatcube'
import { BOARD_BOUNDS, LID_PLATE, PLATE_HALF, pointsAttr, prefersReducedMotion, VIEW_BOX } from 'flatcube/board'
import { createBoard, CubeBoard } from 'flatcube/vue'
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { frameAt, TOTAL_MS } from './unfold'

const board = createBoard()
const ms = shallowRef(0)
let start = 0, raf = 0
const tick = (now: number) => { ms.value = now - start; if (ms.value < TOTAL_MS) raf = requestAnimationFrame(tick) }
function play() {
  cancelAnimationFrame(raf)
  start = performance.now() - (prefersReducedMotion() ? TOTAL_MS : 0)
  raf = requestAnimationFrame(tick)
}
function scramble() {
  const moves: Move[] = Array.from({ length: 20 }, () =>
    ({ layer: FACES[Math.floor(Math.random() * 6)], amount: (1 + Math.floor(Math.random() * 3)) as Move['amount'] }))
  board.reset(applyMoves(SOLVED, moves))
  play()
}
onMounted(play)
onBeforeUnmount(() => { cancelAnimationFrame(raf); board.dispose() })

const done = computed(() => ms.value >= TOTAL_MS)

// the title: just "Cube" while it is a closed cube, then "Tada" types in front of it in two beats, "Ta" as the lid
// swings open and "da" as the board lands, the C dropping to lower case as the T arrives
const BEATS = [3300, 3520, 5900, 6120]
const typed = computed(() => BEATS.filter(at => ms.value >= at).length)
const frame = computed(() => frameAt(board.state.value, board.view.value, ms.value))

// the board's own sizing (see CubeBoard), so the drawing sits exactly over it
const ROOM = '128px'
const [, vbY, vbW, vbH] = VIEW_BOX.split(' ').map(Number)
const scale = `min(100cqw / ${vbW}, (100cqh - ${ROOM}) / ${vbH})`
const fit = {
  aspectRatio: `${vbW} / ${vbH}`,
  maxHeight: `calc(100cqh - ${ROOM})`,
  marginTop: `calc(${vbY - BOARD_BOUNDS.top} * ${scale})`,
  marginBottom: `calc(${PLATE_HALF - vbY - vbH} * ${scale})`,
}
</script>

<template>
  <div class="app">
    <header class="nav">
      <h1 aria-label="Tadacube">
        <span v-for="i in typed" :key="i" class="letter">{{ 'Tada'[i - 1] }}</span>{{ typed ? 'cube' : 'Cube' }}
      </h1>
    </header>
    <main class="stage">
      <div class="room" />
      <div class="stack">
        <div :class="{ waiting: !done }"><CubeBoard :board="board" @turn="board.turn" /></div>
        <svg v-if="!done" :viewBox="VIEW_BOX" :style="fit" class="opening" aria-hidden="true">
          <g :opacity="frame.plates">
            <rect class="plate" :x="-PLATE_HALF" :y="-PLATE_HALF" :width="2 * PLATE_HALF" :height="2 * PLATE_HALF" rx="14" />
            <polygon class="plate lid" :points="pointsAttr(LID_PLATE)" />
          </g>
          <template v-for="s in frame.shapes" :key="s.key">
            <polygon :points="pointsAttr(s.points)" :fill="s.fill" :stroke="s.fill" :opacity="s.opacity" class="face" />
            <polygon v-if="s.shade > 0.01" :points="pointsAttr(s.points)" :opacity="s.shade * s.opacity" class="shade" />
          </template>
        </svg>
      </div>
      <div class="room controls">
        <button class="btn" @click="play">Replay</button>
        <button class="btn" @click="scramble">Scramble</button>
      </div>
    </main>
  </div>
</template>

<style scoped>
.app { height: 100%; touch-action: none; max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; padding-inline: 16px; padding-block-end: calc(12px + env(safe-area-inset-bottom, 0px)); }
.nav { display: flex; align-items: center; padding-block: 8px 4px; min-height: 52px; }
h1 { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.02em; white-space: nowrap; }
/* each letter opens a gap and drops into it, pushing the rest of the word along */
.letter { display: inline-block; vertical-align: bottom; animation: type-in 260ms cubic-bezier(.2, .8, .3, 1) both; }
@keyframes type-in { from { max-width: 0; opacity: 0; transform: translateY(-0.4em); } to { max-width: 1em; opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .letter { animation: none; } }
.stage { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; container-type: size; }
.room { height: 64px; flex: none; }
.controls { display: flex; gap: 8px; justify-content: center; align-items: center; }
.stack { display: grid; }
.stack > * { grid-area: 1 / 1; }
.waiting { visibility: hidden; }
.opening { width: 100%; display: block; overflow: visible; pointer-events: none; }
.plate { fill: var(--plate); }
.lid { stroke: var(--plate); stroke-width: 8; stroke-linejoin: round; }
.face { stroke-width: 1.6; stroke-linejoin: round; }
.shade { fill: #000; }
</style>
