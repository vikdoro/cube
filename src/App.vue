<script setup lang="ts">
// A one-screen app: the Tadaroll title, and the 2×2 Roll board in the middle of the space under it. What will hang
// under the board (Scramble, Next, the hint's progress) goes in `.under`, out of the flow so it never moves the board.
import RollBoard from './components/RollBoard.vue'
import TopBar from './components/TopBar.vue'
import { useRoll } from './composables/useRoll'

const { game, slides, roll } = useRoll()
</script>

<template>
  <div class="app">
    <TopBar />
    <main class="stage"><div class="boardwrap">
      <RollBoard :board="game" :slides="slides" @roll="roll" />
      <div class="under"></div>
    </div></main>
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
</style>
