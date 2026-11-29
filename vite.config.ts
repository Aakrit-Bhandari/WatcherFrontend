import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local builds write into ../public, which the backend already serves.
// Netlify publishes `dist` (see netlify.toml) and passes `--outDir dist`,
// because `../public` sits outside the repo Netlify can deploy.
// `npm run dev` proxies API + image requests to the backend on :3000.
export default defineConfig({
  plugins: [react()],
  build: { outDir: '../public', emptyOutDir: true },
  server: { proxy: { '/api': 'http://localhost:3000', '/files': 'http://localhost:3000' } },
});
