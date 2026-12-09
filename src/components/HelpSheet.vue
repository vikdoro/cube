<script setup lang="ts">
// The help sheet: "How to play", the goal cube, the one line, and the Hints switch (spec 07-help-sheet.md). It only
// reports: the new setting and the close; the app owns both. Turning Hints on closes it after a moment, so the board shows.
import { onBeforeUnmount, useId } from 'vue'
import BottomSheet from './BottomSheet.vue'
import RollCube from './RollCube.vue'
import { SOLVED } from '../roll/model'
import { HELP_TEXT, HELP_TITLE, HINTS, HINTS_NOTE } from '../text'

const props = defineProps<{ open: boolean; hints: boolean }>()
const emit = defineEmits<{ close: []; hints: [on: boolean] }>()

const nameId = useId()
const noteId = useId()

// long enough to see the switch move, then the sheet steps aside
let timer: ReturnType<typeof setTimeout> | undefined
const stop = () => { clearTimeout(timer); timer = undefined }

function toggle() {
  stop()
  const on = !props.hints
  emit('hints', on)
  if (on) timer = setTimeout(() => { timer = undefined; emit('close') }, 260)
}

// closed any other way: no late second close
function close() {
  stop()
  emit('close')
}

onBeforeUnmount(stop)
</script>

<template>
  <BottomSheet :open="open" :title="HELP_TITLE" @close="close">
    <div class="goal">
      <RollCube :way="SOLVED" class="goalcube" aria-hidden="true" />
      <p>{{ HELP_TEXT }}</p>
    </div>
    <button type="button" class="switchrow" role="switch" :aria-checked="hints"
      :aria-labelledby="nameId" :aria-describedby="noteId" @click="toggle">
      <span><b :id="nameId">{{ HINTS }}</b><small :id="noteId">{{ HINTS_NOTE }}</small></span>
      <i class="switch" aria-hidden="true"></i>
    </button>
  </BottomSheet>
</template>

<style scoped>
.goal { display: flex; gap: 12px; align-items: center; }
.goalcube { width: 52px; height: 52px; flex: none; }
.switchrow { appearance: none; border: 0; width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 14px; background: var(--bg); color: inherit; font: inherit; text-align: left; cursor: pointer; }
.switchrow span { flex: 1; display: grid; }
.switchrow small { color: var(--muted); font-size: 13px; }
.switch { width: 51px; height: 31px; border-radius: 16px; background: var(--fill-press); position: relative; transition: background-color .2s; flex: none; }
.switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,.3); transition: transform .2s; }
[aria-checked="true"] .switch { background: var(--green); }
[aria-checked="true"] .switch::after { transform: translateX(20px); }
@media (prefers-reduced-motion: reduce) { .switch, .switch::after { transition: none; } }
</style>
