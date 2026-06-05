import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

const BACKEND = process.env.DATALORE_BACKEND ?? 'http://localhost:8585';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3001,
    strictPort: true,
    proxy: {
      // Regex with `^/api/` so it only matches the actual backend API path
      // (avoids hijacking client routes like /apiCollection/:fqn and /apiEndpoint/:fqn).
      '^/api/': {
        target: BACKEND,
        changeOrigin: true,
      },
    },
  },
});
