<script setup lang="ts">
// Hint in the row under the cube beside Undo. During a drill it is the drill's hint, and Next once solved; outside one
// it leads through the method's steps from wherever the cube is.
import { useMethod } from '../composables/useMethod'
import { usePractice } from '../composables/usePractice'

const { drill, hint, nextPuzzle } = usePractice()
const method = useMethod()
</script>

<template>
  <template v-if="drill">
    <button v-if="!drill.done" class="pill" @click="hint">Hint</button>
    <button v-else class="pill primary" @click="nextPuzzle">Next</button>
  </template>
  <button v-else-if="method.canHint.value" class="pill" @click="method.hint">Hint</button>
</template>

<style scoped>
.pill {
  appearance: none; border: 0; height: 40px; padding: 0 16px; border-radius: 999px; cursor: pointer; pointer-events: auto;
  font: 600 15px var(--round); color: var(--accent); background: var(--card);
  box-shadow: 0 1px 2px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.06);
}
.pill:active { background: var(--fill-press); }
.pill.primary { background: var(--accent); color: #fff; }
</style>
