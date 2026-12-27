import { CATEGORIES, STOREFRONT_CATEGORIES, asChocolate, foldText, isProductId, normalizeProduct } from './catalog';
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from './publicConfig';
import type { CategoryId, Product } from '../types';
import { catalogPublication, featuredDemo, migratedProductIds, useFeaturedFlag } from './catalogFeatures';

export const PREVIEW_SIZE = 4;
export const PAGE_SIZE = 12;
const FRESHNESS_MS = 5 * 60_000;
const BASE_FIELDS = 'id,nome,descricao,preco,categoria,imagem_url,disponivel' +
  (catalogPublication ? ',preco_promocional,imagem_miniatura' : '');
const accentClasses: Record<string, string> = { a: '[aáàâãä]', e: '[eéèêë]', i: '[iíìîï]', o: '[oóòôõö]', u: '[uúùûü]', c: '[cç]', n: '[nñ]' };
function accentPattern(term: string): string {
  return Array.from(foldText(term), char => accentClasses[char] ?? char.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&')).join('');
}
function quoted(pattern: string): string {
  return '"' + pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}
export function catalogTerm(term: string): string {
  return foldText(term.trim()).slice(0, 120);
}

interface Feed {
  items: string[];
  seen: Set<string>;
  offset: number;
  complete: boolean;
  filters: Record<string, string>;
  pending?: Promise<void>;
}
interface Stored {
  product: Product | null;
  checkedAt: number;
}
export interface CatalogPage {
  products: Product[];
  hasMore: boolean;
}

export function createCatalogRepository(fetcher: typeof fetch = (...args) => fetch(...args)) {
  const records = new Map<string, Stored>();
  const feeds = new Map<string, Feed>();
  const pendingIds = new Map<string, Promise<void>>();
  const demoOptions = featuredDemo ? new URLSearchParams(window.location.search) : null;

  async function request(filters: Record<string, string>, limit: number, offset = 0) {
    const params = new URLSearchParams({
      select: useFeaturedFlag ? BASE_FIELDS + ',is_best_seller,is_featured' : BASE_FIELDS,
      disponivel: 'eq.true', order: 'id.asc', ...filters,
      limit: String(limit), offset: String(offset),
    });
    const demoBestsellers = demoOptions?.get('mais-vendidos') ?? demoOptions?.get('destaques');
    const demoBadges = demoOptions?.get('selos');
    if (demoBestsellers != null) params.set('demo_flags', demoBestsellers);
    if (demoBadges != null) params.set('demo_badges', demoBadges);
    const endpoint = featuredDemo ? '/__demo/produtos' : SUPABASE_URL + '/rest/v1/produtos';
    const response = await fetcher(endpoint + '?' + params, {
      headers: featuredDemo ? undefined : { apikey: SUPABASE_PUBLIC_KEY },
      signal: AbortSignal.timeout(12_000), cache: 'no-store', redirect: 'error',
    });
    if (!response.ok) throw new Error('Não foi possível consultar o catálogo.');
    const raw: unknown = await response.json();
    if (!Array.isArray(raw)) throw new Error('Resposta inválida do catálogo.');
    const products = raw.map(row => row && typeof row === 'object' ? normalizeProduct(row, useFeaturedFlag) : null);
    if (products.some(product => product === null)) throw new Error('O catálogo retornou registros inválidos.');
    const checkedAt = Date.now();
    const valid = products.filter((product): product is Product => product !== null);
    if (new Set(valid.map(product => product.id)).size !== valid.length) throw new Error('O catálogo retornou registros duplicados.');
    for (const product of valid) records.set(product.id, { product, checkedAt });
    return valid;
  }

  function getById(id: string): Product | undefined {
    return records.get(id)?.product ?? undefined;
  }

  function filtersFor(category: CategoryId, search: string): Record<string, string> {
    const filters: Record<string, string> = {};
    if (migratedProductIds.length) filters.id = 'not.in.(' + migratedProductIds.join(',') + ')';
    const label = CATEGORIES.find(item => item.id === category)?.label;
    if (category === 'mais-vendidos' && useFeaturedFlag) filters.is_best_seller = 'eq.true';
    else if (category !== 'todos' && label) filters.categoria = 'imatch.^[[:space:]]*' + accentPattern(label) + '[[:space:]]*$';
    if (search) {
      const term = quoted(accentPattern(search));
      filters.or = '(nome.imatch.' + term + ',descricao.imatch.' + term + ',categoria.imatch.' + term + ')';
    }
    return filters;
  }

  function getFeed(category: CategoryId, term: string, priced = false, promo = false): Feed {
    const key = JSON.stringify([category, term, priced, promo]);
    const existing = feeds.get(key);
    if (existing) return existing;
    if (term) {
      const oldSearches = [...feeds].filter(([id, feed]) => JSON.parse(id)[1] && !feed.pending);
      if (oldSearches.length >= 10) feeds.delete(oldSearches[0][0]);
    }
    const filters = filtersFor(category, term);
    if (promo) filters.preco_promocional = 'not.is.null';
    if (priced) filters.preco = 'gte.0.01';
    if (useFeaturedFlag && !priced && !['todos', 'mais-vendidos'].includes(category)) {
      filters.order = 'is_featured.desc,id.asc';
    }
    const feed: Feed = { items: [], seen: new Set(), offset: 0, complete: false, filters };
    feeds.set(key, feed);
    return feed;
  }

  function slice(feed: Feed, count: number): CatalogPage {
    const eligible = feed.items.map(getById).filter((item): item is Product => item !== undefined);
    return { products: eligible.slice(0, count), hasMore: eligible.length > count || !feed.complete };
  }

  async function ensure(feed: Feed, count: number, lookAhead: boolean): Promise<CatalogPage> {
    const target = count + Number(lookAhead);
    while (!feed.complete && feed.items.length < target) {
      if (!feed.pending) {
        const limit = Math.min(PAGE_SIZE + 1, target - feed.items.length);
        feed.pending = request(feed.filters, limit, feed.offset).then(page => {
          feed.offset += page.length;
          feed.complete = page.length < limit || page.every(product => feed.seen.has(product.id));
          for (const product of page) {
            if (feed.seen.has(product.id)) continue;
            feed.seen.add(product.id);
            feed.items.push(product.id);
          }
        }).finally(() => { feed.pending = undefined; });
      }
      await feed.pending;
    }
    return slice(feed, count);
  }

  function page(category: CategoryId, term: string, count = PAGE_SIZE, promo = false) {
    return ensure(getFeed(category, term, false, promo), count, true);
  }

  function preview(category: CategoryId) {
    return ensure(getFeed(category, ''), PREVIEW_SIZE, false);
  }

  function cachedPreview(category: CategoryId) {
    return slice(getFeed(category, ''), PREVIEW_SIZE).products;
  }

  async function suggestions() {
    const feed = getFeed('chocolates', '');
    const preview = await ensure(feed, PREVIEW_SIZE, false);
    const available = preview.products.flatMap(product => asChocolate(product) ?? []);
    if (available.length >= 3 || feed.complete) return available.slice(0, 3);
    const extra = await ensure(getFeed('chocolates', '', true), 3, false);
    return Array.from(new Map([...available, ...extra.products.flatMap(product => asChocolate(product) ?? [])]
      .map(chocolate => [chocolate.id, chocolate])).values()).slice(0, 3);
  }

  async function loadByIds(ids: string[], refreshOld = false) {
    const unique = [...new Set(ids.filter(isProductId))];
    const needed = unique.filter(id => !pendingIds.has(id) && (!records.has(id)
      || (refreshOld && Date.now() - (records.get(id)?.checkedAt ?? 0) > FRESHNESS_MS)));
    for (let offset = 0; offset < needed.length; offset += 30) {
      const batch = needed.slice(offset, offset + 30);
      const task = request({ id: 'in.(' + batch.join(',') + ')' }, batch.length).then(products => {
        const found = new Set(products.map(product => product.id));
        for (const id of batch) if (!found.has(id)) records.set(id, { product: null, checkedAt: Date.now() });
      }).finally(() => batch.forEach(id => pendingIds.delete(id)));
      for (const id of batch) pendingIds.set(id, task);
    }
    await Promise.all(new Set(unique.map(id => pendingIds.get(id)).filter(Boolean)));
    return unique.map(getById).filter((product): product is Product => product !== undefined);
  }

  function areFresh(ids: string[]) {
    return ids.every(id => {
      const record = records.get(id);
      return Boolean(record?.product && Date.now() - record.checkedAt <= FRESHNESS_MS);
    });
  }

  return { page, preview, cachedPreview, suggestions, loadByIds, getById, areFresh };
}

export const catalogRepository = createCatalogRepository();
export const HOME_CATEGORIES = STOREFRONT_CATEGORIES.map(category => category.id);
