import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// This site is a second "view" of the same portfolio. Content (data.js) and the
// shared pictures/docs are read straight from frontend-web, so both sites always
// show the same projects, CV and text. Only the look lives here.
const web = (p) => fileURLToPath(new URL(`../frontend-web/${p}`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  publicDir: web('public'),
  resolve: { alias: { '@content': web('src/data.js') } },
  server: { fs: { allow: ['..'] } },
})
