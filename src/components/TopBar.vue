<script setup lang="ts">
import { computed } from 'vue'
import { isSolved } from 'flatcube'
import { board as cube } from '../board'
import { useOpening } from '../composables/useOpening'
import { usePlayer } from '../composables/usePlayer'
import { usePractice } from '../composables/usePractice'
import { useSheets } from '../composables/useSheets'
import { doneTitle, drillTitle, plural } from '../text'

const { drill, startOver } = usePractice()
const { turnsMade, scramble } = usePlayer()
const sheets = useSheets()
const { playing, title } = useOpening()

// the logo starts over, asking first if that would throw away more than a couple of turns
function onLogo() {
  if (playing.value) return
  if (turnsMade.value > 2) sheets.open('startOver')
  else startOver()
}

// the buttons are hidden until the opening ends, but keep their place so nothing moves when they appear
function onScramble() { if (!playing.value) scramble() }
function onPractice() { if (!playing.value) sheets.open('practice') }

const canScramble = computed(() => isSolved(cube.state.value) && !drill.value)

// during a drill the title gives way to the puzzle and its count; tapping it opens the drill's menu
const count = computed(() => {
  const d = drill.value
  if (!d) return ''
  if (d.done) return doneTitle(d)
  return plural(d.moves, 'move') + (d.hints ? ` · ${plural(d.hints, 'hint')}` : '')
})
</script>

<template>
  <header class="nav">
    <button v-if="drill" class="status" aria-haspopup="dialog" @click="sheets.openIntro(true)">
      <span class="name">{{ drillTitle(drill) }}
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </span>
      <span class="count" aria-live="polite">{{ count }}</span>
    </button>
    <!-- while the opening plays the letters type in (named "Tadacube" throughout); no whitespace between the spans and the word -->
    <h1 v-else>
      <button class="logo" :aria-label="playing ? 'Tadacube' : undefined" :aria-disabled="playing || undefined" @click="onLogo">
        <template v-if="playing"><span v-for="l in title.letters" :key="l.key" :class="{ letter: true, types: l.types }">{{ l.char }}</span>{{ title.word }}</template>
        <template v-else>Tadacube</template>
      </button>
    </h1>
    <button v-if="canScramble" :class="{ waiting: playing }" @click="onScramble">Scramble</button>
    <button aria-haspopup="dialog" :class="{ waiting: playing }" @click="onPractice">Practice</button>
  </header>
</template>

<style scoped>
.nav { display: flex; align-items: center; gap: 8px; padding-block: 8px 4px; min-height: 52px; }
h1 { flex: 1; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
button { appearance: none; border: 0; background: transparent; color: var(--accent); font: 500 16px var(--sans); padding: 8px 6px; border-radius: 10px; cursor: pointer; min-height: 40px; }
.logo { padding: 0; color: inherit; font: inherit; letter-spacing: inherit; white-space: nowrap; }
.waiting { visibility: hidden; }
/* each letter opens a gap and drops into it, pushing the rest of the word along; only letters that type in animate */
.letter { display: inline-block; vertical-align: bottom; }
.types { animation: type-in 260ms cubic-bezier(.2, .8, .3, 1) both; }
@keyframes type-in { from { max-width: 0; opacity: 0; transform: translateY(-0.4em); } to { max-width: 1em; opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .types { animation: none; } }
.status { flex: 1; min-width: 0; display: grid; justify-items: start; padding: 0; color: var(--fg); text-align: start; line-height: 1.2; }
.name { display: flex; align-items: center; gap: 4px; max-width: 100%; font: 700 19px var(--sans); letter-spacing: -0.01em; white-space: nowrap; }
.name svg { flex: none; color: var(--muted); }
.count { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
</style>
