import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  // The backend address can be changed with API_PORT in frontend/.env.local (default 8000).
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': `http://localhost:${env.API_PORT || '8000'}`,
      },
    },
  }
})
