import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

/**
 * `/api` → a running backend (VITE_API_PROXY), looking same-origin to the browser:
 * cookies lose the backend's Domain so localhost keeps the refresh and CSRF cookies,
 * and the Origin header names the backend so its CSRF/CORS checks see a same-site call.
 */
const apiProxy = (target: string): ProxyOptions => ({
  target,
  changeOrigin: true,
  secure: true,
  cookieDomainRewrite: { '*': '' },
  configure: (proxy) => {
    proxy.on('proxyReq', (req) => {
      if (req.getHeader('origin')) req.setHeader('origin', new URL(target).origin);
    });
  },
});

/** Vite setup shared by every app: React, `@/` alias to the app's src, optional `/api` proxy. */
export const appConfig = (appUrl: string) =>
  defineConfig(({ mode }) => {
    const root = fileURLToPath(new URL('.', appUrl));
    const env = loadEnv(mode, root, '');

    return {
      base: env.VITE_BASE_PATH || '/',
      plugins: [react()],
      resolve: { alias: { '@': fileURLToPath(new URL('./src', appUrl)) } },
      server: {
        proxy: env.VITE_API_PROXY ? { '/api': apiProxy(env.VITE_API_PROXY) } : undefined,
      },
    };
  });
