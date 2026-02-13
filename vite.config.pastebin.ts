import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  root: path.resolve(__dirname, 'src/modules/pastebin/web'),
  publicDir: false,
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  css: {
    postcss: path.resolve(__dirname),  // Find postcss.config.js at project root
  },
  build: {
    outDir: path.resolve(__dirname, 'dist-pastebin-web'),
    emptyOutDir: true,
    assetsInlineLimit: 100_000,
  },
})
