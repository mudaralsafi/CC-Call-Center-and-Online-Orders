import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Netlify serves the SPA from the site root, including on nested routes.
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: { outDir: 'dist', assetsDir: 'assets', sourcemap: true },
  server: { port: 5173, host: true },
  preview: { port: 4173 },
});
