import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Only proxy POST /upload (file upload API) — not GET /upload (SPA route)
      '^/upload$': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass(req) {
          // Let GET requests through to React SPA (sidebar nav, direct URL)
          if (req.method === 'GET') return req.url
        },
      },
      '/analyze': 'http://localhost:8000',
      '/report': 'http://localhost:8000',
      '/studies': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass(req) {
          // Only proxy exact /studies or /studies/ — the Studies page is at /studies in SPA
          // but the API GET /studies endpoint returns JSON (Accept: application/json)
          const accept = req.headers['accept'] || ''
          if (accept.includes('text/html')) return req.url
        },
      },
      '/uploads': 'http://localhost:8000',
      '/explain': 'http://localhost:8000',
      '/chat': 'http://localhost:8000',
      '/health': 'http://localhost:8000',
    }
  }
})
