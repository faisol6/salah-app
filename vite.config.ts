import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import quranMeta from './src/content/quran-meta.json';
import simpleMeta from './src/content/quran-simple-meta.json';

// Same name as QURAN_CACHE in src/lib/quran.ts; a new translation version gets a fresh cache.
const QURAN_CACHE = `quran-${quranMeta.key}-${quranMeta.version}`;
const SIMPLE_CACHE = `quran-simple-tanzil-${simpleMeta.version}`;

export default defineConfig({
  // Relative base so the app also works when hosted under a sub-path (e.g. GitHub Pages).
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.svg'],
      manifest: {
        name: 'ละหมาด – เวลา กิบลัต และวิธีละหมาด',
        short_name: 'ละหมาด',
        description: 'เวลาละหมาด 5 เวลา เข็มทิศกิบลัต และสอนวิธีละหมาดทีละขั้น',
        lang: 'th',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0d1713',
        theme_color: '#0f6b4b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2,webp}'],
        // Surah files are big (4 MB total): cache each one the first time it is read, not at install.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/quran\/\d+\.json$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: QURAN_CACHE },
          },
          {
            urlPattern: ({ url }) => /\/quran-simple\/\d+\.json$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: SIMPLE_CACHE },
          },
        ],
      },
    }),
  ],
});
