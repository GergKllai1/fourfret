import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/fourfret/',
  plugins: [svelte()],
  test: { include: ['src/**/*.test.ts'], coverage: { include: ['src/lib/**/*.ts'] } },
})
