import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'favicon.ico', 'apple-touch-icon.png', 'tanq-wordmark.svg', 'share/*.webp'],
      manifest: {
        name: 'TANQ — dziennik treningowy',
        short_name: 'TANQ',
        description: 'Zapisuj treningi siłowe, rutyny i śledź postępy.',
        lang: 'pl',
        theme_color: '#0f1012',
        background_color: '#0f1012',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // /oauth/*: powrót z ekranu zgody Stravy/WHOOP/Dropboxa musi dojść do serwera (wymiana kodu), nie do index.html z pamięci
        navigateFallbackDenylist: [/^\/api\//, /^\/oauth\//],
        runtimeCaching: [
          {
            // lets you start a workout from a routine and pick exercises without signal in the gym.
            // /api/auth/me is NOT cached (the app remembers the last user itself, see lib/pamiec.ts);
            // the cache is deleted on logout, on a 401 and when a different account logs in.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && (url.pathname === '/api/exercises' || url.pathname.startsWith('/api/routines')),
            handler: 'NetworkFirst',
            method: 'GET',
            options: {
              cacheName: 'api-offline',
              networkTimeoutSeconds: 4,
              cacheableResponse: { statuses: [200] },
              expiration: { maxAgeSeconds: 7 * 24 * 3600 },
              // every request carries a different X-Podpis — a Vary on it must not make offline lookups miss
              matchOptions: { ignoreVary: true },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    host: true,
    proxy: { '/api': 'http://localhost:3001' },
  },
});
