import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const N8N = 'http://localhost:5678'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // The browser only ever talks to this dev server. Vite forwards webhook calls to n8n,
    // so there is no cross-origin request and no CORS setup needed in n8n.
    proxy: {
      '/webhook': { target: N8N, changeOrigin: true },
      '/webhook-test': { target: N8N, changeOrigin: true },
    },
  },
})
