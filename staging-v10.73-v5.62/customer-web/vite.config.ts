import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Single-page app. Assets stay on stable relative paths under /assets.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'dist', assetsDir: 'assets', sourcemap: true },
  server: { port: 5173, host: true },
  preview: { port: 4173 },
});
