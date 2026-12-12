import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: 'autoUpdate',

      manifest: {
        id: '/',
        name: 'OAU Connect',
        short_name: 'OAU Connect',
        description: 'Discover, join and pay for campus tutorials.',

        start_url: '/',
        scope: '/',
        display: 'standalone',

        theme_color: '#2A2E9E',
        background_color: '#FAF8F3',

        icons: [
          {
            src: '/brand/logo/app-icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/brand/logo/app-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/brand/logo/app-icon-1024.png',
            sizes: '1024x1024',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },

      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})