import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-catalog-assets',
      apply: 'build',
      writeBundle(options) {
        const output = resolve(root, options.dir ?? 'dist');
        for (const source of ['src/assets/images', 'assets/catalog', 'assets/catalog-images.js']) {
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
