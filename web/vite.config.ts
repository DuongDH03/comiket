/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the site under /<repo>/ (D3); CI sets BASE_PATH. Local dev uses '/'.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig(({ command, mode }) => ({
  base,
  resolve: {
    alias: { '@data': fileURLToPath(new URL('../data', import.meta.url)) },
  },
  server: {
    host: true, // reachable from phones on the LAN
    fs: { allow: ['..'] }, // ../data is outside the Vite root
  },
  plugins: [
    react(),
    // iOS only allows geolocation + service workers over https, also on the LAN.
    command === 'serve' && mode !== 'test' && process.env.NO_SSL !== '1' ? basicSsl() : null,
    VitePWA({
      registerType: 'prompt', // never auto-reload mid-event (ARCHITECTURE: offline/update model)
      injectRegister: null, // we register via useRegisterSW in UpdateBanner
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Ariake Planner',
        short_name: 'Ariake',
        description: 'Offline wishlist, map and route for doujin events at Tokyo Big Sight',
        lang: 'ja',
        theme_color: '#F5F5F2',
        background_color: '#F5F5F2',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything the app needs at the venue is precached, including lazily
        // imported data chunks (seed lists, layouts).
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}))
