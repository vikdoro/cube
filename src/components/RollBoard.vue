<script setup lang="ts">
// The 2×2 board: four cubes that glide to their cells, a drag that emits the rolls it makes, and the slide of a cube
// pushed off one edge back on the other. The game itself lives in the parent; this draws the board it is given.
import { reactive, ref, watch } from 'vue'
import { dragTo, startDrag, type Drag } from '../roll/drag'
import { arrowPath, centre, CUBE_WIDTH, frameBox, selBox, type Slide } from '../roll/geometry'
import type { Board, MoveId } from '../roll/model'
import { BOARD_LABEL } from '../text'
import RollCube from './RollCube.vue'

const props = defineProps<{ board: Board; slides?: readonly Slide[]; arrow?: MoveId | null; frame?: readonly number[]; selected?: number | null }>()
const emit = defineEmits<{ roll: [id: MoveId] }>()

const boardEl = ref<HTMLElement>()
const cubeEls = new Map<number, HTMLElement>()
const setCube = (p: number, c: unknown) => {
  const el = (c as { $el?: HTMLElement } | null)?.$el
  if (el) cubeEls.set(p, el)
  else cubeEls.delete(p)
}

const pct = (n: number) => `${n}%`
const cubeStyle = (p: number) => {
  const { x, y } = centre(props.board.at[p])
  return { left: pct(x), top: pct(y), width: pct(CUBE_WIDTH), height: pct(CUBE_WIDTH) }
}

// the drag: the pure state, the finger's id (a second finger is ignored) and the board's width, measured once
let drag: Drag | null = null
let pointer = -1
let width = 0

function onDown(e: PointerEvent) {
  const el = (e.target as Element).closest<HTMLElement>('[data-p]')
  if (!el || drag || !boardEl.value) return
  drag = startDrag(Number(el.dataset.p), e.clientX, e.clientY)
  pointer = e.pointerId
  width = boardEl.value.getBoundingClientRect().width
  try { el.setPointerCapture(e.pointerId) } catch { /* synthetic events can't be captured */ }
}
function onMove(e: PointerEvent) {
  if (!drag || e.pointerId !== pointer) return
  const r = dragTo(drag, props.board, e.clientX, e.clientY, width)
  drag = r.drag
  for (const id of r.rolls) emit('roll', id)
}
function onEnd(e: PointerEvent) {
  if (e.pointerId === pointer) drag = null
}

// the slide: a copy of the cube slides out over the edge while the cube itself comes in from beyond the far one
interface Ghost { key: number; way: string; x: number; y: number }
const ghosts = ref<Ghost[]>([])
let ghostKey = 0
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

watch(() => props.slides, async list => {
  if (!list?.length || still()) return
  for (const s of list) {
    const el = cubeEls.get(s.piece)
    if (!el) continue
    const end = centre(props.board.at[s.piece])
    el.style.transition = 'none'
    el.style.left = pct(s.enter.x); el.style.top = pct(s.enter.y)
    void el.offsetWidth   // lay it out where it enters before the glide starts
    el.style.transition = ''
    el.style.left = pct(end.x); el.style.top = pct(end.y)
    const g = reactive<Ghost>({ key: ghostKey++, way: s.way, x: s.from.x, y: s.from.y })
    ghosts.value.push(g)
    // drawn at its cell first, then sent out: the next frame's change is what the browser animates
    requestAnimationFrame(() => { void boardEl.value?.offsetWidth; g.x = s.to.x; g.y = s.to.y })
    setTimeout(() => { ghosts.value = ghosts.value.filter(o => o.key !== g.key) }, 220)
  }
}, { flush: 'post' })
</script>

<template>
  <div
    ref="boardEl" class="board" role="group" :aria-label="BOARD_LABEL"
    @pointerdown="onDown" @pointermove="onMove" @pointerup="onEnd" @pointercancel="onEnd" @lostpointercapture="onEnd"
  >
    <RollCube v-for="(_, p) in board.at" :key="p" :ref="c => setCube(p, c)" class="pc" :data-p="p" :way="board.rot[p]" :style="cubeStyle(p)" />
    <RollCube
      v-for="g in ghosts" :key="'g' + g.key" class="pc ghost" aria-hidden="true" :way="g.way"
      :style="{ left: pct(g.x), top: pct(g.y), width: pct(CUBE_WIDTH), height: pct(CUBE_WIDTH) }"
    />
    <!-- last, so it is drawn over the cubes and their copies; the keyboard's white outline goes after the hint's frames, under its arrow -->
    <svg v-if="arrow || frame?.length || selected != null" class="guide" viewBox="0 0 100 100" aria-hidden="true">
      <rect
        v-for="c in frame" :key="c" :x="frameBox(c).x" :y="frameBox(c).y" :width="frameBox(c).size" :height="frameBox(c).size"
        :rx="frameBox(c).r" fill="none" stroke="var(--accent)" stroke-width="1.4"
      />
      <!-- a v-for over zero or one cell, not a v-if: a false v-if leaves an empty comment placeholder in the markup -->
      <rect
        v-for="c in selected == null ? [] : [selected]" :key="c" class="sel" :x="selBox(c).x" :y="selBox(c).y" :width="selBox(c).size" :height="selBox(c).size"
        :rx="selBox(c).r" fill="none" stroke="var(--fg)" stroke-width="0.8"
      />
      <template v-if="arrow">
        <path :d="arrowPath(arrow)" fill="none" stroke="#000" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />
        <path :d="arrowPath(arrow)" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      </template>
    </svg>
  </div>
</template>

<style scoped>
/* a square; `overflow: hidden` cuts the slide's copies off at the edge, `container-type` is what `cqw` in a cube measures */
.board { position: relative; width: 96%; aspect-ratio: 1; margin: 0 auto; overflow: hidden; container-type: inline-size; touch-action: none; user-select: none; -webkit-user-select: none; }
.board > .pc { position: absolute; transform: translate(-50%, -50%); transition: left 0.17s ease-out, top 0.17s ease-out; cursor: grab; }
.board > .ghost { pointer-events: none; }
/* the hint's arrow and frame, and the keyboard's outline, over the whole board; never takes a drag, which belongs to the cubes under it */
.guide { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .board > .pc { transition: none; } }
</style>
