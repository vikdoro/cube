import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // the Vue plugin lets a test render a component to a string (no DOM environment needed)
  plugins: [vue()],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
