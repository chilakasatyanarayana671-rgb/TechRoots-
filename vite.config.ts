import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileViewerRenderers } from '@file-viewer/vite-plugin'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    fileViewerRenderers({
      formats: ['pdf', 'ppt', 'pptx'],
      inject: false,
      copyAssets: true,
      chunkStrategy: 'renderer',
    }),
  ],
})
