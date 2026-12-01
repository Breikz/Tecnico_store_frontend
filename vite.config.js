import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { validateReleaseEnv } from './release-env.js'

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'production') {
    validateReleaseEnv(loadEnv(mode, process.cwd(), 'VITE_'))
  }
  return {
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
  }
})
