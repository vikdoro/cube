<script setup lang="ts">
import { TITLE } from '../text'
</script>

<template>
  <header class="nav"><h1>{{ TITLE }}</h1></header>
</template>

<style scoped>
.nav { display: flex; align-items: center; gap: 8px; padding: 8px 8px 4px; min-height: 56px; }
h1 { flex: 1; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
</style>
