<script setup lang="ts">
// The handle near the bottom edge (two grey bars with a small ? between them), which opens the menu by a tap or a pull
// up, and the menu: a sheet from the bottom over a dimming veil (spec 02-menu-button-and-menu.md in milestone 3). The
// app owns whether it is open; this reports the handle, the close and the new Hints setting. The menu closes by its ✕,
// a tap on the veil, a pull down by its top and Esc (the keys' job). Turning Hints on closes it after a moment, so the
// board shows (the switch shows only while hints are on, `HINTS_ENABLED`; they are off for now, so the focus goes to the ✕). It is not a modal dialog element: the keys already toggle the menu on Esc, which a modal dialog would race, so the app
// makes the stage inert instead, the handle is inert while the menu is open, and focus is moved here by hand.
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import RollCube from './RollCube.vue'
import { SOLVED } from '../roll/model'
import { HINTS_ENABLED } from '../flags'
import { CLOSE_MENU, HINTS, HINTS_NOTE, MENU, MENU_LINES, MENU_TITLE } from '../text'

const props = defineProps<{ open: boolean; hints: boolean }>()
const emit = defineEmits<{ menu: []; close: []; hints: [on: boolean] }>()

const handle = ref<HTMLButtonElement>()
const switchrow = ref<HTMLButtonElement>()
const closer = ref<HTMLButtonElement>()
const headId = useId()
const nameId = useId()
const noteId = useId()

// Pulling up on the handle opens the menu once the finger is 24px above where it started. The click that ends that
// pull is swallowed, so the handle's tap doesn't close it again. Window listeners, as for the pull down below.
let swallow = false
let liftId = -1
let liftY = 0

function lift(e: PointerEvent) {
  swallow = false
  if (props.open) return
  endLift()
  liftId = e.pointerId
  liftY = e.clientY
  window.addEventListener('pointermove', liftMove)
  window.addEventListener('pointerup', endLift)
  window.addEventListener('pointercancel', endLift)
}

function liftMove(e: PointerEvent) {
  if (e.pointerId !== liftId || e.clientY - liftY >= -24) return
  endLift()
  swallow = true
  emit('menu')
}

function endLift() {
  liftId = -1
  window.removeEventListener('pointermove', liftMove)
  window.removeEventListener('pointerup', endLift)
  window.removeEventListener('pointercancel', endLift)
}

function tap() {
  if (swallow) swallow = false
  else emit('menu')
}

// a tap on the veil lands on the veil itself, outside the sheet; a pull down released over it must not count, so the
// press has to have started there too
let pressedOutside = false
function press(e: PointerEvent) {
  pressedOutside = e.target === e.currentTarget
}
function tapOutside(e: MouseEvent) {
  if (pressedOutside && e.target === e.currentTarget) emit('close')
}

// Pulling down by the grab bar or the head: the sheet follows the finger, and past 80px it closes, else it springs back.
// Window listeners rather than pointer capture, which would retarget the ✕'s click.
const pull = ref<number | null>(null) // how far down it is, while a pull lasts
let pointer = -1
let startY = 0

function start(e: PointerEvent) {
  if (pull.value !== null) return // one pointer at a time
  pointer = e.pointerId
  startY = e.clientY
  pull.value = 0
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', end)
  window.addEventListener('pointercancel', end)
}

function move(e: PointerEvent) {
  if (e.pointerId === pointer) pull.value = Math.max(0, e.clientY - startY)
}

function end(e: PointerEvent) {
  if (e.pointerId !== pointer) return
  const far = e.type === 'pointerup' && Math.max(0, e.clientY - startY) > 80
  endPull()
  if (far) emit('close')
}

function endPull() {
  pull.value = null
  window.removeEventListener('pointermove', move)
  window.removeEventListener('pointerup', end)
  window.removeEventListener('pointercancel', end)
}

// long enough to see the switch move, then the menu steps aside
let timer: ReturnType<typeof setTimeout> | undefined
const stop = () => { clearTimeout(timer); timer = undefined }

function toggle() {
  stop()
  const on = !props.hints
  emit('hints', on)
  if (on) timer = setTimeout(() => { timer = undefined; emit('close') }, 260)
}

// the focus goes into the menu, and back to the handle however it closed; a pending close, a pull and a swallowed
// click die with it
watch(() => props.open, open => {
  if (open) (switchrow.value ?? closer.value)?.focus()
  else { stop(); endPull(); pressedOutside = false; swallow = false; handle.value?.focus() }
}, { flush: 'post' })

onBeforeUnmount(() => { stop(); endLift(); endPull() })
</script>

<template>
  <button ref="handle" type="button" class="pull" :aria-label="MENU" :aria-expanded="open" :inert="open"
    @pointerdown="lift" @click="tap">
    <span class="rowq">
      <span class="bar"></span>
      <svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4.9 5.2C5.1 3.6 6.3 2.6 7.9 2.6c1.8 0 3 1.1 3 2.6 0 1.1-.6 1.8-1.5 2.4-1 .6-1.45 1.2-1.45 2.3v.3" />
        <circle cx="7.95" cy="13.08" r="1.1" fill="currentColor" stroke="none" />
      </svg>
      <span class="bar"></span>
    </span>
  </button>
  <div v-if="open" class="veil" @pointerdown="press" @click="tapOutside">
    <section class="bsheet" role="dialog" aria-modal="true" :aria-labelledby="headId"
      :class="{ pulling: pull !== null }" :style="pull ? { transform: `translateY(${pull}px)` } : undefined">
      <div class="grab" aria-hidden="true" @pointerdown="start"></div>
      <div class="head" @pointerdown="start">
        <h2 :id="headId">{{ MENU_TITLE }}</h2>
        <button ref="closer" type="button" class="close" :aria-label="CLOSE_MENU" @click="emit('close')">✕</button>
      </div>
      <div class="menubody">
        <div class="goal">
          <p>{{ MENU_LINES[0] }}<br>{{ MENU_LINES[1] }}</p>
          <RollCube :way="SOLVED" class="goalcube" aria-hidden="true" />
        </div>
        <button v-if="HINTS_ENABLED" ref="switchrow" type="button" class="switchrow" role="switch" :aria-checked="hints"
          :aria-labelledby="nameId" :aria-describedby="noteId" @click="toggle">
          <span><b :id="nameId">{{ HINTS }}</b><small :id="noteId">{{ HINTS_NOTE }}</small></span>
          <i class="switch" aria-hidden="true"></i>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* first, and the rules after it carry no comments between them: the spec's tests read each rule's selector from the text since the previous brace */
@keyframes fade-in { from { opacity: 0; } }
@keyframes sheet-in { from { transform: translateY(24px); opacity: 0; } }
.pull { position: fixed; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); appearance: none; border: 0; background: none; width: 160px; min-height: 44px; padding: 8px 0; display: grid; justify-items: center; align-content: center; touch-action: none; z-index: 16; color: var(--muted); cursor: pointer; }
.rowq { display: flex; align-items: center; gap: 7px; }
.bar { width: 22px; height: 5px; border-radius: 3px; background: #48484a; transition: background-color .2s, width .2s; }
.pull:active .bar { background: var(--muted); width: 26px; }
.pull svg { display: block; }
.veil { position: fixed; inset: 0; z-index: 20; background: rgba(0, 0, 0, .6); display: grid; place-items: end center; animation: fade-in .24s ease-out; }
.bsheet { width: 100%; max-width: 480px; max-height: 88%; overflow: auto; background: var(--card); border-radius: 20px 20px 0 0; padding: 8px 20px calc(24px + env(safe-area-inset-bottom, 0px)); font-size: 15px; line-height: 1.45; overscroll-behavior: contain; animation: sheet-in .24s ease-out; transition: transform .2s ease-out; }
.bsheet.pulling { transition: none; }
.grab { width: 36px; height: 5px; border-radius: 3px; background: var(--fill-press); margin: 0 auto 10px; }
.grab, .head { touch-action: none; user-select: none; -webkit-user-select: none; }
.head { display: flex; align-items: center; }
h2 { flex: 1; margin: 0; font-size: 20px; font-weight: 700; }
.close { appearance: none; border: 0; width: 30px; height: 30px; border-radius: 50%; background: var(--fill); color: var(--muted); font: 600 15px var(--sans); display: grid; place-items: center; padding: 0; cursor: pointer; }
.menubody { display: grid; gap: 16px; padding-top: 14px; }
.goal { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
.goalcube { width: 52px; height: 52px; flex: none; align-self: center; }
.goalcube :deep(.u) { border-radius: 8%; }
.goal p { margin: 0; color: var(--muted); text-wrap: balance; }
.switchrow { appearance: none; border: 0; width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 14px; background: var(--bg); color: inherit; font: inherit; text-align: left; cursor: pointer; }
.switchrow span { flex: 1; display: grid; }
.switchrow small { color: var(--muted); font-size: 13px; }
.switch { width: 51px; height: 31px; border-radius: 16px; background: var(--fill-press); position: relative; transition: background-color .2s; flex: none; }
.switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,.3); transition: transform .2s; }
[aria-checked="true"] .switch { background: var(--green); }
[aria-checked="true"] .switch::after { transform: translateX(20px); }
@media (prefers-reduced-motion: reduce) { .veil, .bsheet { animation: none; } .bar, .switch, .switch::after { transition: none; } }
</style>
