<script setup lang="ts">
// A sheet that slides up from the bottom over the board, as a modal <dialog>. The owner decides when it is open;
// the sheet reports when the player closes it (✕, a tap on the dimmed backdrop, Escape, or a pull down by its top).
import { onBeforeUnmount, ref, useId, useTemplateRef, watch } from 'vue'
import { CLOSE } from '../text'

const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ close: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const headingId = useId()

// after rendering, so the content is in place when the browser focuses its autofocus button
watch(() => props.open, open => {
  const d = dialog.value
  if (open && d && !d.open) d.showModal()
  else if (!open && d?.open) d.close()
}, { flush: 'post' })

// the dialog closed itself (Escape, backdrop): tell the owner, unless the owner was the one closing it
function onClose() {
  if (props.open) emit('close')
}

// a tap on the backdrop lands on the dialog box itself, outside its content; a mouse press on the sheet released over the
// backdrop (a pull up) also sends the click there, so the press must have started outside too
let pressedOutside = false
function onPress(e: PointerEvent) {
  pressedOutside = e.target === dialog.value
}
function onClick(e: MouseEvent) {
  if (pressedOutside && e.target === dialog.value) emit('close')
}

// Pulling down by the grab or the title: the sheet follows the finger, and past 80px it closes, else it springs back.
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
  stop()
  if (far) emit('close')
}

function stop() {
  pull.value = null
  window.removeEventListener('pointermove', move)
  window.removeEventListener('pointerup', end)
  window.removeEventListener('pointercancel', end)
}

onBeforeUnmount(stop)
</script>

<template>
  <dialog ref="dialog" class="sheet" :class="{ pulling: pull !== null }" :style="pull ? { transform: `translateY(${pull}px)` } : undefined"
    :aria-labelledby="headingId" @close="onClose" @pointerdown="onPress" @click="onClick">
    <div class="inner">
      <div class="grab" aria-hidden="true" @pointerdown="start" />
      <div class="head" @pointerdown="start">
        <h2 :id="headingId">{{ title }}</h2>
        <button class="close" :aria-label="CLOSE" @click="emit('close')">✕</button>
      </div>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.sheet { border: 0; padding: 0; margin: auto auto 0; width: 100%; max-width: 480px; max-height: min(88dvh, 680px); background: var(--card); color: var(--fg); border-radius: 20px 20px 0 0; box-shadow: 0 -8px 30px rgba(0,0,0,0.16); overscroll-behavior: contain; transition: transform .2s ease-out; }
.sheet.pulling { transition: none; }
.sheet::backdrop { background: rgba(0,0,0,0.32); }
.sheet[open] { animation: sheet-in 0.24s ease-out; }
.sheet[open]::backdrop { animation: fade-in 0.24s ease-out; }
@keyframes sheet-in { from { transform: translateY(24px); opacity: 0; } }
@keyframes fade-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sheet[open], .sheet[open]::backdrop { animation: none; } }
.inner { padding: 8px 20px calc(20px + env(safe-area-inset-bottom, 0px)); display: grid; gap: 14px; font-size: 15px; line-height: 1.45; }
.grab, .head { touch-action: none; user-select: none; -webkit-user-select: none; }
.grab { justify-self: center; width: 36px; height: 5px; border-radius: 3px; background: var(--fill-press); }
.head { display: flex; align-items: center; gap: 8px; }
h2 { flex: 1; margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.01em; }
.close { appearance: none; border: 0; width: 30px; height: 30px; border-radius: 50%; background: var(--fill); color: var(--muted); font: 600 17px var(--sans); cursor: pointer; display: grid; place-items: center; padding: 0; }
</style>
