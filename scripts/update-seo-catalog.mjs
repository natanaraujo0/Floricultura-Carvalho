import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const input = process.argv[2];
if (!input) throw new Error('Uso: node scripts/update-seo-catalog.mjs caminho/catalogo-publico.json');
const fromRoot = path => new URL('../' + path, import.meta.url);
const load = path => readFileSync(fromRoot(path), 'utf8');
const config = JSON.parse(load('vercel.json'));
const aliases = JSON.parse(load('seo/featured-aliases.json'));
const candidate = JSON.parse(load('seo/featured-aliases-pending.json'));
const rollback = process.argv.includes('--without-featured-aliases');
const confirmed = process.argv.includes('--confirm-19-18');
if (rollback && confirmed) throw new Error('A reversão e a confirmação não podem ser usadas juntas.');
const [candidateId, candidateTarget] = Object.entries(candidate)[0];
const alreadyConfirmed = config.redirects.some(rule =>
  rule.source === '/produto/' + candidateId && rule.destination === '/produto/' + candidateTarget
);
const accepted = confirmed || (!rollback && alreadyConfirmed);
const active = { ...aliases, ...(accepted ? candidate : {}) };
const ruleForPairs = pairs => pairs.flatMap(([oldId, target]) => [
  { source: '/produto/' + oldId, destination: '/produto/' + target, permanent: true },
  ...['/', '/produtos', '/produtos/'].map(source => ({
    source, destination: '/produto/' + target, permanent: true,
    has: [{ type: 'query', key: 'produto', value: oldId }],
  })),
]);
const aliasRules = ruleForPairs(Object.entries({ ...aliases, ...candidate }));
function isAliasRule(rule) {
  return aliasRules.some(alias => rule.source === alias.source && rule.destination === alias.destination
    && (rule.has?.[0]?.value ?? null) === (alias.has?.[0]?.value ?? null));
}
const enableAliases = !rollback && (confirmed || process.argv.includes('--featured-aliases') || config.redirects.some(isAliasRule));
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
const available = rows.filter(row => row?.disponivel === true);
if (enableAliases && Object.entries(active).some(([, id]) => !available.some(row => String(row.id) === id))) {
  throw new Error('Um produto de destino não está disponível. Nenhum arquivo foi atualizado.');
}
const products = available.filter(row => !enableAliases || !Object.hasOwn(active, String(row.id))).map(row => {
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

const capture = '(?<indexedProduct>' + products.map(p => p.id).join('|') + ')';
const previous = config.redirects.filter(rule => rule.destination !== '/produto/:indexedProduct' && !isAliasRule(rule));
config.cleanUrls = true;
config.redirects = [
  ...(enableAliases ? ruleForPairs(Object.entries(active)) : []),
  ...['/', '/produtos', '/produtos/'].map(source => ({
    source, destination: '/produto/:indexedProduct', permanent: true,
    has: [{ type: 'query', key: 'produto', value: capture }],
  })),
  ...previous,
];

writeFileSync(fileURLToPath(fromRoot('seo/catalog.json')), JSON.stringify(products, null, 2) + '\n');
writeFileSync(fileURLToPath(fromRoot('vercel.json')), JSON.stringify(config, null, 2) + '\n');
console.log(products.length + ' produtos preparados para o sitemap. Nenhuma consulta de rede realizada.');
