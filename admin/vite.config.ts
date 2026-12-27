import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { adminAuthOrigin } from './authConfig.ts';
import { staticMediaDevPlugin } from './staticMediaDev.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, 'VITE_ADMIN_');
  const origin = adminAuthOrigin(env.VITE_ADMIN_SUPABASE_URL);
  let mediaOrigin: string | undefined;
  try {
    const mediaUrl = new URL(env.VITE_ADMIN_STATIC_MEDIA_ENDPOINT);
    if (mediaUrl.protocol === 'https:' && !mediaUrl.username && !mediaUrl.password) mediaOrigin = mediaUrl.origin;
  } catch {}
  const devConnect = mode === 'development' ? ["'self'", 'ws://127.0.0.1:4180'] : [];
  const connectSrc = [...devConnect, origin, mediaOrigin].filter(Boolean).join(' ') || "'none'";
  const imageSrc = [...new Set(["'self'", 'blob:', 'https://floriculturacarvalho.com.br', origin].filter(Boolean))].join(' ');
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
    plugins: [react(), staticMediaDevPlugin(fileURLToPath(new URL('../assets/catalog/', import.meta.url))), {
      name: 'fc-admin-auth-csp',
      transformIndexHtml: { order: 'pre', handler: html => html
        .replace('__FC_CONNECT_SRC__', connectSrc)
        .replace('__FC_IMG_SRC__', imageSrc)
        .replace("style-src 'self';", `style-src 'self'${mode === 'development' ? " 'unsafe-inline'" : ''};`) },
    }],
    build: { outDir: 'dist', emptyOutDir: true },
    server: { host: '127.0.0.1', port: 4180, strictPort: true },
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
