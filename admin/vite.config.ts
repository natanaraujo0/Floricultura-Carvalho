import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { adminAuthOrigin } from './authConfig.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, 'VITE_ADMIN_');
  const origin = adminAuthOrigin(env.VITE_ADMIN_SUPABASE_URL);
  const connectSrc = origin ?? "'none'";
  const catalog = new URL('../assets/catalog/', import.meta.url);
  const legacy = readFileSync(new URL('../assets/catalog-images.js', import.meta.url), 'utf8');
  const seo = readFileSync(new URL('../seo/catalog.json', import.meta.url), 'utf8');
  const protectedMedia = new Set((legacy + seo).match(/[a-f0-9]{64}\.webp/g) ?? []);
  const inventory = readdirSync(catalog).filter(name => /^[a-f0-9]{64}\.webp$/.test(name) && !protectedMedia.has(name));
  return {
    root,
    envDir: root,
    define: { __FC_STATIC_MEDIA_CANDIDATES__: JSON.stringify(inventory) },
    publicDir: false,
    plugins: [react(), {
      name: 'fc-admin-auth-csp',
      transformIndexHtml: { order: 'pre', handler: html => html.replace('__FC_CONNECT_SRC__', connectSrc) },
    }],
    build: { outDir: '../.admin-build', emptyOutDir: false },
    preview: { host: '127.0.0.1', port: 4180, strictPort: true,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store',
      },
    },
  };
});
