import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'https://tecfast-api-5n76.onrender.com',
        changeOrigin: true,
      },
      '/health': {
        target: 'https://tecfast-api-5n76.onrender.com',
        changeOrigin: true,
      },
    },
  },
})