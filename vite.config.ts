import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build` writes into ../public, which the backend already serves.
// `npm run dev` proxies API + image requests to the backend on :3000.
export default defineConfig({
  plugins: [react()],
  build: { outDir: '../public', emptyOutDir: true },
  server: { proxy: { '/api': 'http://localhost:3000', '/files': 'http://localhost:3000' } },
});
