<script setup lang="ts">
// The opening, drawn over the board in the box the board occupies, and handed over to it when done. The live board
// is laid out underneath from the start (hidden and inert) so nothing around it moves and the last frame, which is the
// board exactly, gives way to it without a jump. This component drives the clock; useOpening holds the state.
import { BOARD_BOUNDS, LID_PLATE, PLATE_HALF, pointsAttr, VIEW_BOX } from 'flatcube/board'
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { board } from '../board'
import { useOpening } from '../composables/useOpening'
import { frameAt } from '../opening'

const opening = useOpening()
const { playing } = opening
const frame = computed(() => frameAt(board.state.value, board.view.value, opening.ms.value, opening.version.value))

let raf = 0
function tick(now: number) {
  opening.tick(now)
  if (playing.value) raf = requestAnimationFrame(tick)
}
onMounted(() => {
  // the version was chosen at load; a remount after the end, or no opening at all (reduced motion), starts nothing
  opening.start(opening.version.value, performance.now())
  if (playing.value) raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))

// the board's own sizing (see CubeBoard), so the drawing sits exactly over it; keep it in step with CubeBoard's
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
  <!-- not a size container, so the cqw and cqh in `fit` still resolve against the stage, as the board's own do -->
  <div class="stack">
    <div :class="{ waiting: playing }" :inert="playing"><slot /></div>
    <svg v-if="playing" :viewBox="VIEW_BOX" :style="fit" class="opening" aria-hidden="true">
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
</template>

<style scoped>
.stack { display: grid; flex: none; }
.stack > * { grid-area: 1 / 1; }
.waiting { visibility: hidden; }
.opening { width: 100%; display: block; overflow: visible; pointer-events: none; }
.plate { fill: var(--plate); }
.lid { stroke: var(--plate); stroke-width: 8; stroke-linejoin: round; }
.face { stroke-width: 1.6; stroke-linejoin: round; }
.shade { fill: #000; }
</style>
