<script setup lang="ts">
// One bevel cube seen from above: the top face with the four sides as a frame round it. Its way up is the model's
// string; the board and (later) the goal cube in the help sheet both draw it.
import { sideColours, SIDES } from '../roll/geometry'

defineProps<{ way: string }>()
</script>

<template>
  <div class="box">
    <i v-for="s in SIDES" :key="s" :class="s" :style="{ backgroundColor: sideColours(way)[s] }" />
  </div>
</template>

<style scoped>
/* the prototype's bevel look; `cqw` is the board's width (a container), so the top's corners scale with it */
.box { position: relative; background: #111113; border-radius: 9%; }
i { position: absolute; inset: 0; transition: background-color 0.17s; }
.u { inset: 27%; border-radius: 1.4cqw; }
.f { clip-path: polygon(6% 4%, 94% 4%, 72% 25%, 28% 25%); filter: brightness(0.86); }
.n { clip-path: polygon(28% 75%, 72% 75%, 94% 96%, 6% 96%); filter: brightness(0.86); }
.l { clip-path: polygon(4% 6%, 25% 28%, 25% 72%, 4% 94%); filter: brightness(0.86); }
.r { clip-path: polygon(96% 6%, 96% 94%, 75% 72%, 75% 28%); filter: brightness(0.86); }
</style>
