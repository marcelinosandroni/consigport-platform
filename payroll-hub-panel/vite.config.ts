import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// SPA de painel administrativo: não é RSC, não é indexada. Só interatividade.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      '^/(?:_panel|_admin|autorizacoes)': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
    },
  },
})
