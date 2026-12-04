import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        id: '/',
        name: 'Namib Cockpit',
        short_name: 'Namib Cockpit',
        lang: 'fr',
        description: 'Assistance numérique pour la mission Seul dans le Namib.',
        start_url: '/cockpit',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f5efe6',
        theme_color: '#1c1917',
        icons: [
          { src: '/namib-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/namib-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,woff,woff2,webp}'],
        navigateFallbackDenylist: [/^\/(?:api|socket\.io)(?:\/|\?|$)/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/(?:[abc]\.)?tile\.openstreetmap\.org\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'namib-map-tiles',
              expiration: { maxEntries: 80, maxAgeSeconds: 7 * 24 * 60 * 60, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\/v1\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'namib-weather',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 12, maxAgeSeconds: 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true, // accessible depuis les téléphones du réseau local
    allowedHosts: true, // nécessaire pour le tunnel HTTPS (cloudflared)
    proxy: {
      '/api': 'http://localhost:3001',
      '/socket.io': { target: 'http://localhost:3001', ws: true },
    },
  },
})
