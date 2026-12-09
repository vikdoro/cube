<script setup lang="ts">
// The top bar: the Tadaroll title, and the thin blue ? that asks the app to open the help sheet (spec 07-help-sheet.md).
import { HELP_LABEL, TITLE } from '../text'

const emit = defineEmits<{ help: [] }>()
</script>

<template>
  <header class="nav">
    <h1>{{ TITLE }}</h1>
    <button type="button" class="iconbtn" :aria-label="HELP_LABEL" aria-haspopup="dialog" @click="emit('help')">
      <svg viewBox="0 0 16 16" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4.9 5.2C5.1 3.6 6.3 2.6 7.9 2.6c1.8 0 3 1.1 3 2.6 0 1.1-.6 1.8-1.5 2.4-1 .6-1.45 1.2-1.45 2.3v.3" />
        <circle cx="7.95" cy="13.08" r="1.03" fill="currentColor" stroke="none" />
      </svg>
    </button>
  </header>
</template>

<style scoped>
.nav { display: flex; align-items: center; gap: 8px; padding: 8px 8px 4px; min-height: 56px; }
h1 { flex: 1; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
.iconbtn { appearance: none; border: 0; width: 44px; height: 44px; padding: 0; border-radius: 50%; display: grid; place-items: center; color: var(--accent); background: none; cursor: pointer; }
.iconbtn:active { background: var(--fill); }
/* the glyph's ink (stroke included) ends 16px from the screen edge, as the title's left edge does; the button's empty right part goes past */
.nav .iconbtn { margin-right: -16.5px; }
</style>
