import { legacyStoragePhoto, productPhotoUrl, staticProductPhoto } from './staticProductPhoto';
import type { CategoryId, CategoryMeta, ChocolateAddon, Product } from '../types';
import imageManifest from '../../assets/catalog-images.js?raw';
import { SUPABASE_URL, STORE_INFO } from './publicConfig';

import { flowerColors, ROSE_TIERS } from './flowerRules';

export { STORE_INFO, ROSE_TIERS };
export const CATEGORIES: CategoryMeta[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'mais-vendidos', label: 'Mais vendidos' },
  { id: 'baloes', label: 'Balões' },
  { id: 'botoes', label: 'Botões de flores' },
  { id: 'buques', label: 'Buquês' },
  { id: 'buques-especiais', label: 'Buquês especiais' },
  { id: 'cestas', label: 'Cestas' },
  { id: 'cestas-cafe', label: 'Cestas de café da manhã' },
  { id: 'chocolates', label: 'Chocolates' },
  { id: 'pelucias', label: 'Pelúcias' },
];
export const STOREFRONT_CATEGORIES = CATEGORIES.filter(category => category.id !== 'todos');

export function foldText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const variants = JSON.parse(imageManifest.match(/Object\.freeze\(([\s\S]+)\);/)?.[1] ?? '{}') as Record<string, { thumb: string; detail: string }>;
const assetBase = import.meta.env?.BASE_URL ?? '/';
function productImages(raw: unknown, thumbnail: unknown) {
  if (typeof raw !== 'string') return {};
  const localPrincipal = staticProductPhoto(raw);
  if (localPrincipal) {
    return {
      originalImage: localPrincipal,
      image: productPhotoUrl(typeof thumbnail === 'string' ? thumbnail : undefined) ?? localPrincipal,
      detailImage: localPrincipal,
    };
  }
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return {};
    const prefix = '/storage/v1/object/public/';
    if (url.origin === SUPABASE_URL && url.pathname.startsWith(prefix)) {
      const key = decodeURIComponent(url.pathname.slice(prefix.length));
      const mapped = Object.hasOwn(variants, key) ? variants[key] : undefined;
      if (mapped) {
        const detail = staticProductPhoto('/assets/catalog/' + mapped.detail);
        const thumb = staticProductPhoto('/assets/catalog/' + mapped.thumb);
        if (detail && thumb) return { originalImage: detail, image: thumb, detailImage: detail };
      }
      const legacy = legacyStoragePhoto(raw);
      if (legacy) return {
        originalImage: legacy,
        image: legacyStoragePhoto(typeof thumbnail === 'string' ? thumbnail : undefined) ?? legacy,
        detailImage: legacy,
      };
    }
    return {};
  } catch {
    return {};
  }
}
function priceInReais(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const amount = String(value).trim();
  if (!/^\d+(?:\.\d{1,2}0*)?$/.test(amount)) return null;
  const [whole, fraction = ''] = amount.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
  return Number.isSafeInteger(cents) && cents > 0 && cents <= 2 ** 52 - 1 ? cents / 100 : null;
}

export function isProductId(value: unknown): value is string {
  return typeof value === 'string' && Number.isSafeInteger(Number(value)) && String(Number(value)) === value;
}

export function normalizeProduct(row: Record<string, unknown>, useFeaturedFlag = false): Product | null {
  const id = String(row.id ?? '');
  if (!isProductId(id) || row.disponivel !== true || typeof row.nome !== 'string' || typeof row.categoria !== 'string') return null;
  const name = row.nome.replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim();
  if (!name) return null;
  const label = row.categoria.trim();
  if (!label) return null;
  const category = STOREFRONT_CATEGORIES.find(item => foldText(item.label) === foldText(label));
  const description = typeof row.descricao === 'string' ? row.descricao : '';
  const idCategory = category?.id ?? 'todos';
  const normalPrice = idCategory === 'buques' ? ROSE_TIERS[0].price : priceInReais(row.preco);
  const offer = idCategory === 'buques' ? null : priceInReais(row.preco_promocional);
  const isPromo = offer !== null && normalPrice !== null && offer < normalPrice;
  const basePrice = isPromo ? offer : normalPrice;
  return {
    id, name, category: idCategory, categoryLabel: category?.label ?? label,
    shortDescription: description, fullDescription: description,
    basePrice, isPromo, originalPrice: isPromo ? normalPrice : undefined,
    isBestseller: useFeaturedFlag ? row.is_best_seller === true : idCategory === 'mais-vendidos',
    isFeatured: useFeaturedFlag ? row.is_featured === true : idCategory === 'mais-vendidos',
    priceFrom: idCategory === 'buques',
    colors: flowerColors(idCategory, name + ' ' + description),
    stemTiers: idCategory === 'buques' ? ROSE_TIERS : undefined,
    includes: [], availabilityNote: '',
    ...productImages(row.imagem_url, row.imagem_miniatura),
  };
}

export function asChocolate(product: Product): ChocolateAddon | null {
  if (product.category !== 'chocolates' || product.basePrice === null) return null;
  return { id: product.id, name: product.name, subtitle: product.shortDescription,
    price: product.basePrice, image: product.image, originalImage: product.originalImage };
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export function formatBRL(value: number | null): string {
  return value === null ? 'Indisponível para compra' : brl.format(value);
}
