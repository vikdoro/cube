<script setup lang="ts">
// A one-screen app: the Tadaroll title, and the 2×2 Roll board in the middle of the space under it. What hangs under
// the board goes in `.under`, out of the flow so it never moves the board: the Scramble button once the board is solved
// (Next and the hint's progress later), in a row whose middle slot the buttons take turns in. The ? in the bar opens the
// help sheet; whether it is open is the app's (`help`), as it is screen state, not game state.
import { computed, ref } from 'vue'
import HelpSheet from './components/HelpSheet.vue'
import RollBoard from './components/RollBoard.vue'
import ScrambleButton from './components/ScrambleButton.vue'
import TopBar from './components/TopBar.vue'
import { useRoll } from './composables/useRoll'
import { solved } from './roll/model'

const { game, hints, slides, roll, scramble, setHints } = useRoll()
const help = ref(false)
// the board itself, not `game.won`: a saved home board with no rolls counts too
const done = computed(() => solved(game.value))
</script>

<template>
  <div class="app">
    <TopBar @help="help = true" />
    <main class="stage"><div class="boardwrap">
      <RollBoard :board="game" :slides="slides" @roll="roll" />
      <div class="under"><div class="row"><span class="mid">
        <Transition name="fade"><ScrambleButton v-if="done" @click="scramble" /></Transition>
      </span></div></div>
    </div></main>
    <HelpSheet :open="help" :hints="hints" @close="help = false" @hints="setHints" />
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
/* children overlaid and centred: Scramble and, later, Next take turns in one place */
.mid { display: grid; }
.mid > * { grid-area: 1 / 1; justify-self: center; }
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
/* a fading-out button can't be pressed twice */
.fade-leave-active { pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .fade-enter-active, .fade-leave-active { transition: none; } }
</style>
