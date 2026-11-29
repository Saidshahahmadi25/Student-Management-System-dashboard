import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Any request to /api is forwarded to the Express backend,
    // so the frontend can call "/api/..." without CORS problems.
    // Set API_PROXY to point at a different backend (e.g. a second copy on another port).
    proxy: {
      '/api': process.env.API_PROXY || 'http://localhost:5000',
    },
  },
})
