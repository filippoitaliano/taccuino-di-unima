import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // percorsi relativi: funziona in qualsiasi cartella o hosting statico
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: id => (id.includes('node_modules/three') ? 'three' : undefined) } } },
  test: { environment: 'node' },
})
