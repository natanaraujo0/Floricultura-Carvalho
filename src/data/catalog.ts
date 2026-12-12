import type { CategoryId, CategoryMeta, ChocolateAddon, Product, RoseColorOption } from '../types';
import imageManifest from '../../assets/catalog-images.js?raw';
import { SUPABASE_URL, STORE_INFO } from './publicConfig';

export { STORE_INFO };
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

export const ROSE_TIERS = [
  { count: 3, label: '3 rosas', price: 100 },
  { count: 4, label: '4 rosas', price: 130 },
  { count: 6, label: '6 rosas', price: 180 },
  { count: 8, label: '8 rosas', price: 200 },
  { count: 10, label: '10 rosas', price: 250 },
];

const red = { id: 'vermelha', swatchStyle: '#A52F3C' };
const pink = { id: 'rosa', swatchStyle: '#D88DA0' };
const white = { id: 'branca', swatchStyle: '#FFF9EF' };
const mixed = { id: 'variadas', label: 'Cores variadas', swatchStyle: 'conic-gradient(#A52F3C, #D88DA0, #FFF9EF, #A52F3C)' };
const basic = [{ ...red, label: 'Vermelha' }, { ...pink, label: 'Rosa' }, { ...white, label: 'Branca' }];
const special = [{ ...white, label: 'Branca' }, { ...pink, label: 'Rosa' }, { ...red, label: 'Vermelha' }, mixed];
const standard = [{ ...white, label: 'Brancas' }, { ...pink, label: 'Rosas' }, { ...red, label: 'Vermelhas' }, mixed];

export function foldText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function flowerColors(category: CategoryId, text: string): RoseColorOption[] | undefined {
  if (category === 'buques') return standard;
  if (category === 'buques-especiais') return special;
  if (category !== 'botoes') return undefined;
  const hasSeveralRoses = /\b(?:duas|dois|três|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte)\s+rosas\b/i.test(text)
    || Array.from(text.matchAll(/\b(\d+)\s+rosas\b/gi)).some(([, count]) => Number(count) >= 2);
  return hasSeveralRoses ? [...basic, mixed] : basic;
}

const variants = JSON.parse(imageManifest.match(/Object\.freeze\(([\s\S]+)\);/)?.[1] ?? '{}') as Record<string, { thumb: string; detail: string }>;
const assetBase = import.meta.env?.BASE_URL ?? '/';
function productImages(raw: unknown) {
  if (typeof raw !== 'string') return {};
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) return {};
    const originalImage = url.href;
    const prefix = '/storage/v1/object/public/';
    if (url.origin === SUPABASE_URL && !url.search && url.pathname.startsWith(prefix)) {
      const key = decodeURIComponent(url.pathname.slice(prefix.length));
      const mapped = Object.hasOwn(variants, key) ? variants[key] : undefined;
      if (mapped) return {
        originalImage,
        image: assetBase + 'assets/catalog/' + mapped.thumb,
        detailImage: assetBase + 'assets/catalog/' + mapped.detail,
      };
    }
    return { originalImage, image: originalImage, detailImage: originalImage };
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
  const basePrice = idCategory === 'buques' ? ROSE_TIERS[0].price : priceInReais(row.preco);
  return {
    id, name, category: idCategory, categoryLabel: category?.label ?? label,
    shortDescription: description, fullDescription: description,
    basePrice,
    isBestseller: useFeaturedFlag ? row.is_best_seller === true : idCategory === 'mais-vendidos',
    isFeatured: useFeaturedFlag ? row.is_featured === true : idCategory === 'mais-vendidos',
    priceFrom: idCategory === 'buques',
    colors: flowerColors(idCategory, name + ' ' + description),
    stemTiers: idCategory === 'buques' ? ROSE_TIERS : undefined,
    includes: [], availabilityNote: '',
    ...productImages(row.imagem_url),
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
