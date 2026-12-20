import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const N8N = 'http://localhost:5678'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    strictPort: true,
    // Same approach as the careers site: the browser only talks to Vite, Vite forwards to n8n.
    proxy: {
      '/webhook': { target: N8N, changeOrigin: true },
      '/webhook-test': { target: N8N, changeOrigin: true },
    },
  },
})
