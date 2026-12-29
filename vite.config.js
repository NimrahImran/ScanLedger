import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Absolute address used by link-preview cards (WhatsApp, LinkedIn). Override with VITE_SITE_URL.
  process.env.VITE_SITE_URL = (env.VITE_SITE_URL || 'https://scanledger-gamma.vercel.app').replace(/\/$/, '');
  return {
    plugins: [react()],
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1100,
      rollupOptions: { output: { manualChunks: { three: ['three'], react: ['react', 'react-dom', 'react-router-dom'] } } },
    },
    test: { include: ['tests/**/*.test.js'] },
  };
});
