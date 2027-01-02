import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // The new site is a demo: on everywhere except a Vercel Production build,
    // so merging it by mistake leaves the live site as it is. The owners' demo is
    // a separate Vercel project, which sets DEMO_SITE to show it in Production.
    __DEMO__: JSON.stringify(process.env.VERCEL_ENV !== 'production' || process.env.DEMO_SITE === 'true'),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
