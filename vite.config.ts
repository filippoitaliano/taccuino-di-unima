import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { ponte3ds } from './ponte/ponte.ts'

export default defineConfig({
  base: './', // percorsi relativi: funziona in qualsiasi cartella o hosting statico
  plugins: [react(), ponte3ds()],
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: id => (id.includes('node_modules/three') ? 'three' : undefined) } } },
  test: { environment: 'node' },
})
