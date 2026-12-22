import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode preview` puts everything into one HTML file for sharing a preview.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'preview' ? [viteSingleFile()] : [])],
  // The address that a new Supabase project already accepts in sign-in letters.
  server: { port: 3000, strictPort: true },
  // The contrast test reads the real token file.
  test: { css: true },
  build: { outDir: mode === 'preview' ? 'dist-preview' : 'dist' },
}))
