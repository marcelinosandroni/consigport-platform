import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The panel talks to the mock API on the same origin: `/_panel`, `/_admin`
// and `/autorizacoes` are proxied to the mock container (nginx in the image,
// Vite in dev/preview). No CORS, no absolute URL in the browser.
const mockUpstream = process.env.MOCK_UPSTREAM ?? 'http://127.0.0.1:8081'

const proxy = {
  '/_panel': { target: mockUpstream, changeOrigin: true },
  '/_admin': { target: mockUpstream, changeOrigin: true },
  '/autorizacoes': { target: mockUpstream, changeOrigin: true },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy,
  },
  preview: {
    port: 5174,
    host: '0.0.0.0',
    proxy,
  },
  build: {
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
})
