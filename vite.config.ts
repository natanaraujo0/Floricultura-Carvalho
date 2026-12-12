import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { storefrontSeo } from './seo/build.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

const seo = storefrontSeo(root);
const featuredDemo = process.env.FLORICULTURA_FEATURED_DEMO === '1';
if (featuredDemo && process.env.VERCEL) throw new Error('A demonstração é exclusiva da prévia local.');

export default defineConfig({
  define: {
    __FEATURED_DEMO__: JSON.stringify(featuredDemo),
    __FEATURED_ALIASES__: JSON.stringify(seo.aliases),
    __INDEXED_PRODUCT_IDS__: JSON.stringify(seo.ids),
    __PRODUCT_TITLE_QUALIFIERS__: JSON.stringify(seo.qualifiers),
  },
  plugins: [
    react(),
    tailwindcss(),
    seo.plugin,
    {
      name: 'copy-catalog-assets',
      apply: 'build',
      writeBundle(options) {
        const output = resolve(root, options.dir ?? 'dist');
        for (const source of ['assets/catalog', 'assets/catalog-images.js']) {
          const destination = resolve(output, source);
          mkdirSync(dirname(destination), { recursive: true });
          cpSync(resolve(root, source), destination, { recursive: true });
        }
      },
    },
  ],
  resolve: {
    alias: { '@': root },
  },
});
