<script setup lang="ts">
// The opening, drawn over the board in the box the board occupies, and handed over to it when done. The live board
// is laid out underneath from the start (hidden and inert) so nothing around it moves and the last frame, which is the
// board exactly, gives way to it without a jump. This component drives the clock; useOpening holds the state. It also
// listens for the tap or key that skips it, and keeps that input from doing anything else (see openingSkip.ts).
import { BOARD_BOUNDS, LID_PLATE, PLATE_HALF, pointsAttr, VIEW_BOX } from 'flatcube/board'
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { board } from '../board'
import { useOpening } from '../composables/useOpening'
import { frameAt } from '../opening'
import { createSkipGuard, keepsBrowserDefault, type SkipInput } from '../openingSkip'

const opening = useOpening()
const { playing } = opening
const frame = computed(() => frameAt(board.state.value, board.view.value, opening.ms.value, opening.version.value))

const guard = createSkipGuard()
const EVENTS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'keydown', 'keyup'] as const

function toInput(e: Event): SkipInput {
  if (e instanceof KeyboardEvent) {
    return e.type === 'keydown' ? { type: 'keydown', code: e.code, repeat: e.repeat } : { type: 'keyup', code: e.code }
  }
  if (e instanceof PointerEvent) return { type: e.type as 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', pointerId: e.pointerId }
  return { type: 'click' }
}

// on window in the capture phase, so it runs before the board's, the buttons' and the keyboard's own listeners
function onInput(e: Event) {
  const verdict = guard.handle(toInput(e), playing.value)
  if (verdict === 'skip') opening.finish()
  if (verdict !== 'pass') {
    e.stopImmediatePropagation()
    if (!(e instanceof KeyboardEvent && keepsBrowserDefault(e))) e.preventDefault()
  }
  // the guard passes everything once idle and not playing, so taking the listeners off is only tidiness
  if (!playing.value && guard.idle) unlisten()
}
function listen() {
  for (const type of EVENTS) window.addEventListener(type, onInput, { capture: true })
}
function unlisten() {
  for (const type of EVENTS) window.removeEventListener(type, onInput, { capture: true })
}
watch(playing, (p) => { if (!p && guard.idle) unlisten() })

let raf = 0
function tick(now: number) {
  opening.tick(now)
  if (playing.value) raf = requestAnimationFrame(tick)
}
onMounted(() => {
  // the version was chosen at load; a remount after the end, or no opening at all (reduced motion), starts nothing
  opening.start(opening.version.value, performance.now())
  if (playing.value) {
    listen()
    raf = requestAnimationFrame(tick)
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  unlisten()
})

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
