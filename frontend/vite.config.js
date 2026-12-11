import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  define: mode === 'vercel' ? { 'import.meta.env.VITE_API_URL': JSON.stringify('/api') } : {},
  server: {
    proxy: {
      // Django's CSRF check compares the browser's Origin with this Host.
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false },
      '/media': 'http://127.0.0.1:8000',
    },
  },
  plugins: [react()],
}))
