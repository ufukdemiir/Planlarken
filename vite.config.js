import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages alt dizininde (/Planlarken/) çalışması için göreli base
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900
  }
})
