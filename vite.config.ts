import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import path from 'path'
import pastebinDevServer from './plugins/vite-pastebin-server'

export default defineConfig({
  plugins: [
    react(),
    // Auto-start PasteBin server during `npm run dev`
    pastebinDevServer(),
    electron([
      {
        entry: 'electron/main.ts',
        onstart(options) {
          options.startup()
        },
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: [
                'electron',
                'electron-updater',
                'electron-is-dev',
                'express',
                'ws',
                'http',
                'https',
                'os',
                'fs',
                'path',
                'net',
                'events',
                'stream',
                'url',
                'util',
                'crypto',
                'buffer',
                'querystring',
                'zlib',
              ],
            },
          },
        },
      },
      {
        entry: 'electron/preload.ts',
        onstart(options) {
          options.reload()
        },
        vite: {
          build: {
            outDir: 'dist-electron',
          },
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
  },
})
