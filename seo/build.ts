import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { POLICY_COMPANY } from '../src/data/policies.ts';
import { STORE_INFO } from '../src/data/publicConfig.ts';
import { HOME_DESCRIPTION, HOME_HEADING, HOME_TITLE, SITE_ORIGIN, indexedProductPath, productDescription, productTitle } from '../src/data/seoMetadata.ts';

interface SnapshotProduct {
  id: string;
  name: string;
  category: string;
  description: string;
  thumb?: string;
  price?: number;
}

const escape = (text: string) => text.replace(/[&<>"']/gu, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));

const floricultura = {
  '@context': 'https://schema.org',
  '@type': 'Florist',
  '@id': SITE_ORIGIN + '/#floricultura',
  name: POLICY_COMPANY.tradeName,
  legalName: POLICY_COMPANY.legalName,
  taxID: POLICY_COMPANY.cnpj,
  url: SITE_ORIGIN + '/',
  image: SITE_ORIGIN + '/assets/products/logo_rosa.png',
  telephone: '+' + STORE_INFO.whatsappNumber,
  email: POLICY_COMPANY.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Rua Luís Gonzaga dos Santos, 702, Pajuçara',
    addressLocality: 'Maracanaú',
    addressRegion: 'CE',
    postalCode: POLICY_COMPANY.postalCode,
    addressCountry: 'BR',
  },
};

export function storefrontSeo(root: string): { plugin: Plugin; ids: string[]; qualifiers: Record<string, string>; aliases: Record<string, string> } {
  const snapshot = JSON.parse(readFileSync(resolve(root, 'seo/catalog.json'), 'utf8')) as SnapshotProduct[];
  const aliases = JSON.parse(readFileSync(resolve(root, 'seo/featured-aliases.json'), 'utf8')) as Record<string, string>;
  const conditional = JSON.parse(readFileSync(resolve(root, 'seo/featured-aliases-pending.json'), 'utf8')) as Record<string, string>;
  const config = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8')) as { cleanUrls?: boolean; redirects: { source: string; destination: string; has?: { type: string; key: string; value: string }[] }[] };
  const [pendingId, pendingTarget] = Object.entries(conditional)[0];
  const pendingRoute = config.redirects.some(rule =>
    rule.source === '/produto/' + pendingId && rule.destination === '/produto/' + pendingTarget
  );
  if (pendingRoute) {
    if (snapshot.some(product => product.id === pendingId) || !snapshot.some(product => product.id === pendingTarget)) {
      throw new Error('Snapshot incompatível com a confirmação de 19 → 18.');
    }
    aliases[pendingId] = pendingTarget;
  }
  const demo = process.env.FLORICULTURA_FEATURED_DEMO === '1';
  const products = demo ? snapshot.filter(product => !Object.hasOwn(aliases, product.id)) : snapshot;
  const ids = products.map(product => product.id);
  const grouped = new Map<string, SnapshotProduct[]>();
  for (const product of products) {
    const name = product.name.toLocaleLowerCase('pt-BR');
    grouped.set(name, [...grouped.get(name) ?? [], product]);
  }
  const qualifiers: Record<string, string> = {};
  for (const group of grouped.values()) {
    if (group.length < 2) continue;
    for (const product of group) {
      const siblings = group.filter(item => item.category === product.category);
      qualifiers[product.id] = siblings.length === 1 ? product.category : 'ref. ' + product.id;
    }
  }
  const indexed = process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production';
  const capture = '(?<indexedProduct>' + snapshot.map(product => product.id).join('|') + ')';
  if (!ids.length || new Set(ids).size !== ids.length || ids.some(id => !/^[1-9]\d*$/u.test(id))
      || config.cleanUrls !== true || !['/', '/produtos', '/produtos/'].every(source =>
        config.redirects.some(rule => rule.source === source && rule.destination === '/produto/:indexedProduct'
          && rule.has?.some(match => match.type === 'query' && match.key === 'produto' && match.value === capture)))) {
    throw new Error('Catálogo e rotas de SEO divergentes. Atualize com scripts/update-seo-catalog.mjs.');
  }

  const hasAliasRedirects = Object.entries(aliases).some(([oldId, target]) =>
    config.redirects.some(rule => rule.source === '/produto/' + oldId && rule.destination === '/produto/' + target)
  );
  if (indexed && hasAliasRedirects && process.env.VITE_CATALOG_BEST_SELLER_FIELD !== '1') {
    throw new Error('A publicação com redirecionamentos de aliases exige VITE_CATALOG_BEST_SELLER_FIELD=1.');
  }
  if (indexed && process.env.VITE_CATALOG_BEST_SELLER_FIELD === '1'
      && Object.entries(aliases).some(([oldId, target]) => ids.includes(oldId) || !ids.includes(target)
        || !config.redirects.some(rule => rule.source === '/produto/' + oldId && rule.destination === '/produto/' + target)
        || !['/', '/produtos', '/produtos/'].every(source => config.redirects.some(rule =>
          rule.source === source && rule.destination === '/produto/' + target
            && rule.has?.some(match => match.type === 'query' && match.key === 'produto' && match.value === oldId))))) {
    throw new Error('Atualize o snapshot com --featured-aliases antes de ativar a migração em produção.');
  }

  const homeUrl = SITE_ORIGIN + '/';
  const logo = SITE_ORIGIN + '/assets/products/logo_rosa.png';

  function html(template: string, product?: SnapshotProduct) {
    const qualifier = product && qualifiers[product.id];
    const title = product ? productTitle(product.name, qualifier) : HOME_TITLE;
    const summary = product ? productDescription(product.name, product.description, qualifier) : HOME_DESCRIPTION;
    const canonical = product ? SITE_ORIGIN + indexedProductPath(product.id) : homeUrl;
    const image = product?.thumb ? SITE_ORIGIN + '/assets/catalog/' + product.thumb : logo;
    const head = [
      '<title>' + escape(title) + '</title>',
      '<meta name="description" content="' + escape(summary) + '">',
      '<link rel="canonical" href="' + escape(canonical) + '">',
      '<meta property="og:title" content="' + escape(title) + '">',
      '<meta property="og:description" content="' + escape(summary) + '">',
      '<meta property="og:url" content="' + escape(canonical) + '">',
      '<meta property="og:type" content="' + (product ? 'product' : 'website') + '">',
      '<meta property="og:image" content="' + escape(image) + '">',
      '<meta name="twitter:card" content="summary">',
    ];
    if (!indexed) head.push('<meta name="robots" content="noindex, nofollow">');
    if (product) {
      const price = typeof product.price === 'number' && Number.isFinite(product.price) && product.price > 0 ? product.price : undefined;
      const schema = { '@context': 'https://schema.org', '@type': 'Product', sku: product.id,
        name: product.name, description: summary, url: canonical,
        ...(product.thumb && { image: [image] }),
        ...(price !== undefined && product.thumb && {
          offers: { '@type': 'Offer', url: canonical, priceCurrency: 'BRL', price: price.toFixed(2),
            availability: 'https://schema.org/InStock' },
        }),
      };
      head.push('<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>');
    }
    if (!product) head.push('<script type="application/ld+json">' + JSON.stringify(floricultura).replace(/</g, '\\u003c') + '</script>');

    const visible = product
      ? '<h1 class="text-2xl font-semibold">' + escape(product.name) + '</h1><p>' + escape(product.category)
        + '</p><p>' + escape(product.description || summary) + '</p>'
        + (product.thumb ? '<img width="480" src="' + escape(image) + '" alt="' + escape(product.name) + '">' : '')
        + (product.thumb && typeof product.price === 'number' && product.price > 0
          ? '<p>' + escape(product.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })) + '</p>' : '')
        + '<a href="/">Voltar ao catálogo</a>'
      : '<h1 class="text-2xl font-semibold">' + escape(HOME_HEADING) + '</h1><p>' + escape(HOME_DESCRIPTION)
        + '</p><p>' + escape(POLICY_COMPANY.address + ', CEP ' + POLICY_COMPANY.postalCode)
        + '</p><h2 class="text-lg font-semibold">Catálogo da Floricultura Carvalho</h2><ul>'
        + products.map(item => '<li><a href="' + indexedProductPath(item.id) + '">' + escape(item.name) + '</a></li>').join('')
        + '</ul>';
    const metadata = /<title>[\s\S]*?<!-- end storefront metadata -->/;
    if (!metadata.test(template) || !template.includes('<div id="root"></div>')) throw new Error('Modelo HTML de SEO incompatível.');
    return template.replace(metadata, () => head.join('\n'))
      .replace('<div id="root"></div>', () => '<div id="root"><main class="mx-auto max-w-5xl space-y-4 p-6">' + visible + '</main></div>');
  }

  return {
    ids,
    qualifiers,
    aliases,
    plugin: {
      name: 'storefront-seo',
      apply: 'build',
      writeBundle(options) {
        const output = resolve(root, options.dir ?? 'dist');
        const index = resolve(output, 'index.html');
        const template = readFileSync(index, 'utf8');
        writeFileSync(index, html(template));
        for (const product of products) {
          const target = resolve(output, '.' + indexedProductPath(product.id) + '.html');
          mkdirSync(dirname(target), { recursive: true });
          writeFileSync(target, html(template, product));
        }
        const paths = [homeUrl, ...ids.map(id => SITE_ORIGIN + indexedProductPath(id))];
        writeFileSync(resolve(output, 'sitemap.xml'),
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + paths.map(url => '  <url><loc>' + escape(url) + '</loc></url>').join('\n') + '\n</urlset>\n');
        writeFileSync(resolve(output, 'robots.txt'), 'User-agent: *\nDisallow:\n'
          + (indexed ? 'Sitemap: ' + SITE_ORIGIN + '/sitemap.xml\n' : ''));
      },
      configureServer(server) {
        server.middlewares.use('/robots.txt', (_req, res) => {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('User-agent: *\nDisallow:\n');
        });
      },
    },
  };
}
