import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      '/_panel': { target: 'http://localhost:8081', changeOrigin: true },
      '/_admin': { target: 'http://localhost:8081', changeOrigin: true },
    },
  },
})
