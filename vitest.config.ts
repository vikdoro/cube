import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // the Vue plugin lets a test render a component to a string (no DOM environment needed)
  plugins: [vue()],
  test: {
    include: ['src/**/*.test.ts'],
    // let style.css through (Vitest empties CSS by default, `?raw` included) so `style.test.ts` can read its rules
    css: { include: [/\/src\/style\.css/] },
  },
})
