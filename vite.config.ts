import { configDefaults, defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/Hamster/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'fonts/*.woff2'],
      manifest: {
        name: 'Hamster',
        short_name: 'Hamster',
        description: 'Local-first food diary',
        theme_color: '#f2ede0',
        background_color: '#f2ede0',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    setupFiles: ['fake-indexeddb/auto'],
    exclude: [...configDefaults.exclude, '.claude/**', 'e2e/**'],
  },
});
