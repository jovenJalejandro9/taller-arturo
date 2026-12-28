import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  cacheDir: './node_modules/.vite',
  server: { host: true, port: 4276, strictPort: true },
});
