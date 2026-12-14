import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import stylex from '@stylexjs/unplugin';

// The rebuilt Prospect (11 Dec 2026). Built into ../v2 and served beside the current app, so the two can be switched.
export default defineConfig({
  base: './',
  plugins: [stylex.vite(), react()],
  build: { outDir: '../v2', emptyOutDir: true, manifest: 'files.json' },   // files.json: every built file, fetched ahead by sw.js
});
