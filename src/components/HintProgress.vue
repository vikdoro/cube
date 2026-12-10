<script setup lang="ts">
// The hint's progress under Next: a dot per stage, all one size (the current one blue, finished ones a dimmer blue,
// later ones grey), and the stage's name. The dots are one picture for a screen reader. Spec:
// docs/milestones/03-menu-and-plainer-hints/01-plainer-hint-progress.md.
import type { Progress } from '../roll/hints'
import { hintStage, STAGE_NAMES } from '../text'

defineProps<{ progress: Progress }>()
</script>

<template>
  <div class="quiet">
    <div class="pips" role="img" :aria-label="hintStage(progress.stage + 1, progress.stages)">
      <i v-for="(_, i) in progress.stages" :key="i" :class="{ done: i < progress.stage, now: i === progress.stage }" />
    </div>
    <div class="label">{{ STAGE_NAMES[progress.kind] }}</div>
  </div>
</template>

<style scoped>
.quiet { display: grid; gap: 10px; justify-items: center; padding-inline: 8px; }
.pips { display: flex; gap: 7px; align-items: center; }
.pips i { width: 8px; height: 8px; border-radius: 50%; background: var(--fill-press); transition: background-color .2s; }
.pips i.done { background: rgba(10, 132, 255, .45); }
.pips i.now { background: var(--accent); }
.label { color: var(--muted); font: 600 13px var(--round); margin-top: -4px; }
/* up to 700px tall: tighter, with App's rule, so the stage name clears the handle at 390×667 and isn't cut off at 390×553 */
@media (max-height: 700px) { .quiet { gap: 6px; } .label { margin-top: -2px; } }
</style>
