<script setup lang="ts">
import { computed } from 'vue'
import { board } from '../board'
import { useMethod } from '../composables/useMethod'
import { stageLabel } from '../text'

const { badge } = board
const { label } = useMethod()
// a step's label shows here for a moment; a move being made takes the space back at once
const stage = computed(() => !badge.value.on && label.value ? stageLabel(label.value.stage, label.value.base) : '')
</script>

<template>
  <!-- the space over the cube, Undo's row mirrored: the move being made, as far above the cube as Undo is below it -->
  <div class="row">
    <div v-if="stage" class="pill stage on" aria-live="polite">{{ stage }}</div>
    <div v-else class="pill" :class="{ on: badge.on }" aria-live="polite">{{ badge.text }}</div>
  </div>
</template>

<style scoped>
.row { flex: 1 0 0; min-height: 64px; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.pill {
  padding: 4px 12px; white-space: nowrap; font: 700 15px var(--round); color: var(--accent); background: var(--card);
  border-radius: 999px; box-shadow: 0 1px 2px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.06);
  opacity: 0; transition: opacity 0.2s;
}
.pill.on { opacity: 1; }
.pill.stage { color: #fff; background: var(--accent); animation: rise 0.25s ease-out; }
@keyframes rise { from { opacity: 0; transform: translateY(4px); } }
</style>
