import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    // Mesmo origem: o painel reverse-proxy para o mock da Central nos caminhos
    // administrativos e do painel, sem necessidade de CORS.
    proxy: {
      '/_panel': { target: 'http://localhost:8081', changeOrigin: true },
      '/_admin': { target: 'http://localhost:8081', changeOrigin: true },
    },
  },
})
