import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // GitHub Pages serves this project from /Schedule-TH/.
  // Keep `/` in development so `npm run dev` stays at the root URL.
  base: mode === 'production' ? '/Schedule-TH/' : '/',
}))
