<script setup lang="ts">
// The hint's progress under Next: a dot per stage (the current one long), the stage's name, and a box per roll with
// its arrow. Each row is one picture for a screen reader, so the arrows aren't read one by one. Spec:
// docs/milestones/02-tadaroll/08-hints-on-the-board.md.
import type { Progress } from '../roll/hints'
import { hintRoll, hintStage, rollArrow, STAGE_NAMES } from '../text'

defineProps<{ progress: Progress }>()
</script>

<template>
  <div class="quiet">
    <div class="pips" role="img" :aria-label="hintStage(progress.stage + 1, progress.stages)">
      <i v-for="(_, i) in progress.stages" :key="i" :class="{ done: i < progress.stage, now: i === progress.stage }" />
    </div>
    <div class="label">{{ STAGE_NAMES[progress.kind] }}</div>
    <div class="segs" role="img" :aria-label="hintRoll(progress.done + 1, progress.rolls.length)">
      <span
        v-for="(m, i) in progress.rolls" :key="i"
        :class="{ done: i < progress.done, now: i === progress.done && !progress.back, undo: i === progress.done && progress.back }"
      >{{ rollArrow(m) }}</span>
    </div>
  </div>
</template>

<style scoped>
.quiet { display: grid; gap: 10px; justify-items: center; padding-inline: 8px; }
.pips { display: flex; gap: 6px; align-items: center; }
.pips i { width: 8px; height: 8px; border-radius: 4px; background: var(--fill-press); transition: width .2s, background-color .2s; }
.pips i.done { background: rgba(10, 132, 255, .45); }
.pips i.now { width: 22px; background: var(--accent); }
.label { color: var(--muted); font: 600 13px var(--round); margin-top: -4px; }
.segs { display: flex; gap: 6px; width: 100%; }
.segs span { flex: 1; height: 40px; border-radius: 10px; display: grid; place-items: center; background: var(--fill); color: var(--muted); font: 700 20px/1 var(--round); }
.segs span.done { background: rgba(10, 132, 255, .22); color: var(--accent); }
.segs span.now { background: var(--accent); color: #fff; }
.segs span.undo { background: var(--orange); color: #000; }
/* iPhone SE (390×667): tighter, so the boxes aren't cut off at the bottom */
@media (max-height: 700px) { .quiet { gap: 6px; } .label { margin-top: -2px; } .segs span { height: 34px; } }
</style>
