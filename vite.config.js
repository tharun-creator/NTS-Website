import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // The new site is a demo: on everywhere except a Vercel Production build,
    // so merging it by mistake leaves the live site as it is.
    __DEMO__: JSON.stringify(process.env.VERCEL_ENV !== 'production'),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
