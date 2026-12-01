import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { validateReleaseEnv } from './release-env.js'

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'production') {
    validateReleaseEnv(loadEnv(mode, process.cwd(), 'VITE_'))
  }
  return { plugins: [react(), tailwindcss()] }
})
