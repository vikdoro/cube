<script setup lang="ts">
// The top bar: a small solved cube as a decorative logo (so the solved state is always quietly on screen) and the
// Tadaroll title. It has no control: the menu is `GameMenu.vue` (spec 02-menu-button-and-menu.md in milestone 3).
import RollCube from './RollCube.vue'
import { SOLVED } from '../roll/model'
import { TITLE } from '../text'
</script>

<template>
  <header class="nav">
    <RollCube :way="SOLVED" class="logo" aria-hidden="true" />
    <h1>{{ TITLE }}</h1>
  </header>
</template>

<style scoped>
.nav { display: flex; align-items: center; gap: 10px; padding: 8px 8px 4px; min-height: 56px; position: relative; z-index: 16; }
/* the logo is fixed in size: the board sizes its cubes' corners from its width, this one can't */
.logo { width: 32px; height: 32px; flex: none; cursor: default; }
.logo :deep(.u) { border-radius: 8%; }
h1 { flex: 1; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; user-select: none; -webkit-user-select: none; cursor: default; }
</style>
