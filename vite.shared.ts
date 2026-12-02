import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/**
 * Vite setup shared by every app: React, `@/` alias to the app's src,
 * optional `/api` proxy to a running backend (VITE_API_PROXY).
 */
export const appConfig = (appUrl: string) =>
  defineConfig(({ mode }) => {
    const root = fileURLToPath(new URL('.', appUrl));
    const env = loadEnv(mode, root, '');

    return {
      base: env.VITE_BASE_PATH || '/',
      plugins: [react()],
      resolve: { alias: { '@': fileURLToPath(new URL('./src', appUrl)) } },
      server: {
        proxy: env.VITE_API_PROXY ? { '/api': { target: env.VITE_API_PROXY, changeOrigin: true } } : undefined,
      },
    };
  });
