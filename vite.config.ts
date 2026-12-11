import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        // Large, stable libraries get their own files. They stay cached across
        // releases, so a new build only replaces the small app chunk.
        manualChunks: {
          radix: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
          dexie: ['dexie'],
        },
      },
    },
  },
})
