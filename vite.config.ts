import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const REPO = 'monovra'

export default defineConfig({
  base: process.env.NODE_ENV === 'production' ? `/${REPO}/` : '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Monovra',
        short_name: 'Monovra',
        description: 'Money Outflow, Value & Record Analytics',
        display: 'standalone',
        start_url: `/${REPO}/`,
        scope: `/${REPO}/`,
        background_color: '#165756',
        theme_color: '#165756',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
})