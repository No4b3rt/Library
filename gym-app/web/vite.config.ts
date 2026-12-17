import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Seria — dziennik treningowy',
        short_name: 'Seria',
        description: 'Zapisuj treningi siłowe, rutyny i śledź postępy.',
        lang: 'pl',
        theme_color: '#17181b',
        background_color: '#17181b',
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
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // lets you start a workout from a routine and pick exercises without signal in the gym
            urlPattern: ({ url }) => url.pathname === '/api/exercises' || url.pathname.startsWith('/api/routines') || url.pathname === '/api/auth/me',
            handler: 'NetworkFirst',
            method: 'GET',
            options: { cacheName: 'api-offline', networkTimeoutSeconds: 4 },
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
