import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { cpSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, defineConfig } from 'vite';
import { storefrontSeo } from './seo/build.ts';
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from './src/data/publicConfig.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

const seo = storefrontSeo(root);

function mediaRetirements() {
  const plan = process.env.FC_STATIC_RETIRE_PLAN;
  if (!plan) return new Set<string>();
  const archive = process.env.FC_STATIC_RETIRE_ARCHIVE;
  const confirmation = process.env.FC_STATIC_RETIRE_CONFIRM;
  const bytes = readFileSync(plan);
  const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex');
  if (!archive || confirmation !== digest(bytes)) {
    throw new Error('A retirada de mídia exige um acervo de recuperação e a confirmação pelo SHA-256 do plano.');
  }
  const data = JSON.parse(bytes.toString('utf8'));
  const age = Date.now() - Date.parse(data.revisado_em);
  if (!Number.isFinite(age) || age < 0 || age > 15 * 60_000 || !Array.isArray(data.arquivos)) {
    throw new Error('Atualize a conferência das referências antes de retirar mídia.');
  }
  const protectedNames = new Set(
    ['assets/catalog-images.js', 'seo/catalog.json']
      .flatMap(file => readFileSync(resolve(root, file), 'utf8').match(/[a-f0-9]{64}\.webp/g) ?? []),
  );
  for (const file of data.arquivos) {
    if (typeof file !== 'string' || !/^[a-f0-9]{64}\.webp$/.test(file) || protectedNames.has(file)) {
      throw new Error('Plano contém um arquivo inválido ou protegido.');
    }
    const hash = file.slice(0, -5);
    if (digest(readFileSync(resolve(root, 'assets/catalog', file))) !== hash ||
        digest(readFileSync(resolve(archive, file))) !== hash) {
      throw new Error('O original e o acervo precisam corresponder ao SHA-256.');
    }
  }
  return new Set<string>(data.arquivos);
}

const retirements = mediaRetirements();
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
      name: 'build-admin-page',
      apply: 'build',
      async writeBundle(options) {
        const output = resolve(root, options.dir ?? 'dist');
        const adminOutput = resolve(output, 'admin');
        const settings = {
          VITE_ADMIN_SUPABASE_URL: SUPABASE_URL,
          VITE_ADMIN_SUPABASE_PUBLISHABLE_KEY: SUPABASE_PUBLIC_KEY,
          VITE_ADMIN_CATALOG_READ_ONLY: '0',
          VITE_ADMIN_CATALOG_RPC: '1',
          VITE_ADMIN_MEDIA_UPLOAD: process.env.FC_MEDIA_ENABLED === '1' ? '1' : '0',
        };
        const previous = Object.fromEntries(Object.keys(settings).map(key => [key, process.env[key]]));
        try {
          Object.assign(process.env, settings);
          await build({
            configFile: resolve(root, 'admin/vite.config.ts'),
            base: '/admin/',
            build: { outDir: adminOutput, emptyOutDir: true },
          });
          // Vercel cleanUrls serves the root admin.html at /admin.
          renameSync(resolve(adminOutput, 'index.html'), resolve(output, 'admin.html'));
        } finally {
          for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
          }
        }
      },
    },
    {
      name: 'copy-catalog-assets',
      apply: 'build',
      writeBundle(options) {
        const output = resolve(root, options.dir ?? 'dist');
        for (const source of ['assets/catalog', 'assets/catalog-images.js']) {
          const destination = resolve(output, source);
          mkdirSync(dirname(destination), { recursive: true });
          cpSync(resolve(root, source), destination, {
            recursive: true,
            filter: path => source !== 'assets/catalog' || !retirements.has(basename(path)),
          });
        }
      },
    },
  ],
  resolve: {
    alias: { '@': root },
  },
});
