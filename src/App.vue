<script setup lang="ts">
// A one-screen app: the Tadaroll title, and the 2×2 Roll board in the middle of the space under it. What hangs under
// the board goes in `.under`, out of the flow so it never moves the board: the Scramble button once the board is solved,
// or with Hints on and the board not solved Next (which makes the hinted roll) and the hint's progress, in a row whose
// middle slot the two buttons take turns in. The arrow and the frame are drawn on the board itself. The handle near the
// bottom edge opens the menu, a sheet over a veil, with the stage inert behind it; whether it is open is the app's
// (`menu`), as it is screen state, not game state. The keyboard (arrows move a thin white outline on a cell, Shift+arrow
// rolls its line, ⌘Z / Ctrl+Z steps back, N, Enter, Esc opens and closes the menu) listens on the document while the app is
// mounted; the outline shows once an arrow is used and hides on a touch or click.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import GameMenu from './components/GameMenu.vue'
import HintProgress from './components/HintProgress.vue'
import NextButton from './components/NextButton.vue'
import RollBoard from './components/RollBoard.vue'
import ScrambleButton from './components/ScrambleButton.vue'
import TopBar from './components/TopBar.vue'
import { createKeys } from './composables/useKeys'
import { useRoll } from './composables/useRoll'
import { framed, nextRoll, progress } from './roll/hints'
import { solved } from './roll/model'

const { game, hints, hint, slides, roll, next, scramble, setHints } = useRoll()
const menu = ref(false)
const { selected, attach } = createKeys(useRoll(), menu)
let detach: (() => void) | undefined
onMounted(() => { detach = attach() })
onBeforeUnmount(() => detach?.())
// the board itself, not `game.won`: a saved home board with no rolls counts too
const done = computed(() => solved(game.value))
// the hint's roll (the arrow), the cubes its routine changes (the frame) and how far along it is
const arrow = computed(() => nextRoll(hint.value))
const frame = computed(() => hint.value ? framed(hint.value, game.value) : [])
const steps = computed(() => hint.value && progress(hint.value))
</script>

<template>
  <div class="app">
    <TopBar />
    <main class="stage" :inert="menu"><div class="boardwrap">
      <RollBoard :board="game" :slides="slides" :arrow="arrow" :frame="frame" :selected="selected" @roll="roll" />
      <div class="under">
        <div class="row"><span class="mid">
          <Transition name="fade"><ScrambleButton v-if="done" @click="scramble" /></Transition>
          <Transition name="fade"><NextButton v-if="hint" @click="next" /></Transition>
        </span></div>
        <Transition name="fade"><HintProgress v-if="steps" :progress="steps" /></Transition>
      </div>
    </div></main>
    <GameMenu :open="menu" :hints="hints" @menu="menu = !menu" @close="menu = false" @hints="setHints" />
  </div>
</template>

<style scoped>
.app { height: 100%; max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; padding-inline: 8px; padding-block-end: calc(16px + env(safe-area-inset-bottom, 0px)); touch-action: none; }
/* the board's centre sits 28px above the middle of the space under the title, leaving room for what hangs under it */
.stage { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; padding-bottom: 56px; container-type: size; }
.boardwrap { position: relative; }
/* never taller than the space it sits in (short landscape screens) */
.boardwrap :deep(.board) { width: min(96%, 100cqh); }
.under { position: absolute; left: 0; right: 0; top: 100%; padding-top: 24px; }
.row { min-height: 72px; display: grid; justify-content: center; align-items: center; padding-inline: 8px; }
/* children overlaid and centred: Scramble and Next take turns in one place */
.mid { display: grid; }
.mid > * { grid-area: 1 / 1; justify-self: center; }
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
/* a fading-out button can't be pressed twice */
.fade-leave-active { pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .fade-enter-active, .fade-leave-active { transition: none; } }
/* up to 700px tall (390×667 included) the stage name under the dots would sit on the handle at the bottom, and in
   Safari on an iPhone SE (390×553) it would be cut off (measured, milestone 3 feature 5) */
@media (max-height: 700px) { .under { padding-top: 12px; } .row { min-height: 56px; } }
</style>
