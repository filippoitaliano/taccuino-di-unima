import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { bridge3ds } from './bridge/bridge.ts'

export default defineConfig({
  base: './', // relative paths: it works in any folder or static host
  plugins: [react(), bridge3ds()],
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: id => (id.includes('node_modules/three') ? 'three' : undefined) } } },
  test: { environment: 'node', setupFiles: ['./src/tests/language.ts'], projects: [ // the same checks in both languages; the 3DS ones have no words, so once is enough
    { extends: true, test: { name: 'it', env: { LANGUAGE: 'it' } } },
    { extends: true, test: { name: 'en', env: { LANGUAGE: 'en' }, exclude: ['node_modules/**', 'src/tests/{bridge,line,dictionary}.test.ts'] } }] },
})
