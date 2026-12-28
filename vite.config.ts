import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { prerender } from './prerender.ts'

export default defineConfig({
  base: '/fourfret/',
  plugins: [
    svelte(),
    prerender(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registers without the plugin's own client, which would reload the page during playing.
      injectRegister: 'script-defer',
      workbox: { skipWaiting: true, clientsClaim: true, globPatterns: ['**/*.{js,css,html,woff2,mp3,webp}'], navigateFallbackDenylist: [/\.xml$/] },
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Fourfret',
        short_name: 'Fourfret',
        description: 'Practise bass scales and speed with a metronome, find notes on the fretboard and train your ear.',
        display: 'standalone',
        start_url: '/fourfret/',
        scope: '/fourfret/',
        background_color: '#120a08',
        theme_color: '#120a08',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'], coverage: { include: ['src/lib/**/*.ts'] } },
})
