import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const input = process.argv[2];
if (!input) throw new Error('Uso: node scripts/update-seo-catalog.mjs caminho/catalogo-publico.json');
const fromRoot = path => new URL('../' + path, import.meta.url);
const load = path => readFileSync(fromRoot(path), 'utf8');
const rows = JSON.parse(readFileSync(input, 'utf8'));
if (!Array.isArray(rows) || !rows.length) throw new Error('Exporte o catálogo público como uma lista JSON com produtos.');
const manifest = JSON.parse(load('assets/catalog-images.js').match(/Object\.freeze\(([\s\S]+)\);/)[1]);
const storageOrigin = load('src/data/publicConfig.ts').match(/SUPABASE_URL = "(https:\/\/[^"]+)"/)[1];
const text = value => typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : '';
function thumbnail(raw) {
  try {
    const url = new URL(raw);
    const prefix = '/storage/v1/object/public/';
    if (url.origin !== storageOrigin || url.search || !url.pathname.startsWith(prefix)) return undefined;
    const key = decodeURIComponent(url.pathname.slice(prefix.length));
    const thumb = Object.hasOwn(manifest, key) ? manifest[key].thumb : undefined;
    if (/^[a-f0-9]{64}\.webp$/u.test(thumb ?? '') && existsSync(fromRoot('assets/catalog/' + thumb))) return thumb;
  } catch {}
  return undefined;
}
const products = rows.filter(row => row?.disponivel === true).map(row => {
  const id = String(row.id ?? '');
  const name = text(row.nome);
  const category = text(row.categoria);
  if (!/^[1-9]\d*$/u.test(id) || !Number.isSafeInteger(Number(id)) || !name || !category) {
    throw new Error('Registro público inválido. Confira id, nome e categoria na origem.');
  }
  return { id, name, category, description: text(row.descricao), thumb: thumbnail(row.imagem_url) };
}).sort((a, b) => Number(a.id) - Number(b.id));
if (!products.length || new Set(products.map(p => p.id)).size !== products.length) {
  throw new Error('Catálogo público vazio ou com IDs duplicados.');
}

const config = JSON.parse(load('vercel.json'));
const capture = '(?<indexedProduct>' + products.map(p => p.id).join('|') + ')';
const previous = config.redirects.filter(rule => rule.destination !== '/produto/:indexedProduct');
config.cleanUrls = true;
config.redirects = [
  ...['/', '/produtos', '/produtos/'].map(source => ({
    source, destination: '/produto/:indexedProduct', permanent: true,
    has: [{ type: 'query', key: 'produto', value: capture }],
  })),
  ...previous,
];

writeFileSync(fileURLToPath(fromRoot('seo/catalog.json')), JSON.stringify(products, null, 2) + '\n');
writeFileSync(fileURLToPath(fromRoot('vercel.json')), JSON.stringify(config, null, 2) + '\n');
console.log(products.length + ' produtos preparados para o sitemap. Nenhuma consulta de rede realizada.');
