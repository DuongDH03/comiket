/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import ios15Fallbacks from './scripts/postcss-ios15.ts'

// GitHub Pages serves the site under /<repo>/ (D3); CI sets BASE_PATH. Local dev uses '/'.
const base = process.env.BASE_PATH ?? '/'

// Vite's "baseline-widely-available" with Safari lowered to 15.0 (D18).
const BUILD_TARGET = ['chrome111', 'edge111', 'firefox114', 'safari15', 'ios15']

export default defineConfig(({ command, mode }) => ({
  base,
  resolve: {
    alias: { '@data': fileURLToPath(new URL('../data', import.meta.url)) },
  },
  server: {
    host: true, // reachable from phones on the LAN
    fs: { allow: ['..'] }, // ../data is outside the Vite root
  },
  build: {
    // Browser floor (D18): iOS/Safari 15.0, one of us has an older iPhone. Vite's
    // default floor is Safari 16.4. Also sets the CSS target (prefixes) and is
    // checked after every build by scripts/compat-audit.mjs.
    target: BUILD_TARGET,
  },
  css: {
    postcss: {
      // color-mix()/dvh fallbacks for Safari < 16.2 / 15.4, resolved from the tokens (D18)
      plugins: [ios15Fallbacks({ tokens: [fileURLToPath(new URL('src/index.css', import.meta.url))] })],
    },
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
        theme_color: '#F3EDE2',
        background_color: '#F3EDE2',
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
        globPatterns: ['**/*.{js,css,html,svg,png,webp,webmanifest,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // First install: take control right away so runtime caches (avatars) work
        // on the very first visit. Updates still wait for the user (prompt).
        clientsClaim: true,
        // Circle avatars (online-only, low priority): cache the images the first
        // time they're seen so they still show at the venue with no signal. Only
        // real profile pictures: never unavatar.io, which can serve X's login wall (D21).
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname === 'pbs.twimg.com' && url.pathname.startsWith('/profile_images/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'avatars',
              expiration: { maxEntries: 600, maxAgeSeconds: 60 * 24 * 3600 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
}))
