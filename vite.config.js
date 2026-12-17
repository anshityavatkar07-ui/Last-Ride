import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Last-Ride/',
  server: {
    port: 5173,
    host: '127.0.0.1'
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0
  }
});
