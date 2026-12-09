<script setup lang="ts">
// The small blue pill that deals a new scramble once the board is solved; its look is `.roundbtn` in style.css.
import { SCRAMBLE } from '../text'
</script>

<template>
  <button type="button" class="roundbtn go pill">
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3.5h4.5V8" /><path d="M3.5 20 20.5 3.5" /><path d="M20.5 16v4.5H16" /><path d="m14.5 14.5 6 6" /><path d="M3.5 4 9 9.5" /></svg><span>{{ SCRAMBLE }}</span>
  </button>
</template>
