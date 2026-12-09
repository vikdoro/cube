<script setup lang="ts">
// The round Next button: it makes the hinted roll (the click falls through to the root, the app wires it). Its look is
// `.roundbtn` in style.css. Spec: docs/milestones/02-tadaroll/08-hints-on-the-board.md.
import { NEXT_LABEL } from '../text'
</script>

<template>
  <button type="button" class="roundbtn" :aria-label="NEXT_LABEL">
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 5.5 15 12l-9 6.5z" fill="currentColor" /><path d="M18.5 5.5v13" />
    </svg>
  </button>
</template>
