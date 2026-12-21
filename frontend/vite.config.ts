import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['sb-3p9mn4dfl71k.vercel.run', 'sb-479q2f5rdwrk.vercel.run', 'sb-6x4m3tqcjmjx.vercel.run'],
    proxy: {
      '/api/v1/finance-ai': {
        target: process.env.VITE_AI_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true,
      },
      '/api': process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080',
      '/v3/api-docs': process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080',
      '/swagger-ui': process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080',
    },
  },
})
