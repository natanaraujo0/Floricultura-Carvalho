import type { CartItem, Product } from '../types';
import { asChocolate, formatBRL, isProductId } from './catalog';
import { canonicalProductId } from './catalogFeatures';

export const CARD_LIMIT = 140;
export const CART_KEY = 'floricultura_carvalho_catalog_cart_v1';
const LEGACY_KEY = 'floricultura-carvalho-cart-v1';

export type CartSelection = Pick<CartItem, 'productId' | 'quantity' | 'selectedColor' | 'selectedStems' | 'cardMessage' | 'needsColor'> & {
  addons: { id: string }[];
};

export const wellFormed = (value: string) => value.replace(/[\uD800-\uDFFF]/gu, '\uFFFD');

export function cardText(value: unknown) {
  return typeof value === 'string' ? wellFormed(value.slice(0, CARD_LIMIT)).trim() || undefined : undefined;
}

export function priceCents(value: number | null) {
  const cents = value === null ? 0 : Math.round(value * 100);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export const formatCents = (cents: number | null) => formatBRL(cents === null ? null : cents / 100);
export const lineCents = (item: CartItem) => item.unitPriceCents * item.quantity;
export const totalCents = (items: CartItem[]) => items.reduce((sum, item) => sum + lineCents(item), 0);
export const validTotal = (items: CartItem[]) => Number.isSafeInteger(totalCents(items));

export function selectionKey(item: CartSelection) {
  return JSON.stringify([item.productId, item.selectedColor, item.selectedStems, cardText(item.cardMessage),
    [...new Set(item.addons.map(addon => addon.id))].sort()]);
}

function readStorage(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); }
  catch { return null; }
}

function readSelections(raw: unknown, legacy = false): CartSelection[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(entry => {
    if (!entry || typeof entry !== 'object') return [];
    const productId = legacy ? entry.id : entry.productId;
    const color = legacy ? entry.color : entry.selectedColor;
    const stems = legacy && Number.isSafeInteger(entry.roses) ? entry.roses + ' rosas' : entry.selectedStems;
    if (!isProductId(productId) || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1) return [];
    return [{
      productId, quantity: entry.quantity,
      selectedColor: typeof color === 'string' ? color : undefined,
      needsColor: entry.needsColor === true ? true : undefined,
      selectedStems: typeof stems === 'string' ? stems : undefined,
      cardMessage: cardText(entry.cardMessage),
      addons: Array.isArray(entry.addons)
        ? entry.addons.flatMap((addon: { id?: unknown } | null) => isProductId(addon?.id) ? [{ id: addon.id }] : [])
        : [],
    }];
  });
}

export function readSavedCart() {
  const data = readStorage(CART_KEY);
  if (data && typeof data === 'object' && 'version' in data && data.version === 2
      && 'items' in data && Array.isArray(data.items)) {
    return { current: readSelections(data.items), legacy: [] };
  }
  return { current: readSelections(data), legacy: readSelections(readStorage(LEGACY_KEY), true) };
}

export function saveCart(items: CartItem[]) {
  // The migration marker and items are written together. Keep the old key for rollback.
  localStorage.setItem(CART_KEY, JSON.stringify({ version: 2, items }));
}

export function cartIds(items: CartSelection[]) {
  return [...new Set(items.flatMap(item => [canonicalProductId(item.productId), ...item.addons.map(addon => addon.id)]))];
}

function securePhoto(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

export function reconcileCart(items: CartSelection[], lookup: (id: string) => Product | undefined): CartItem[] {
  const result: CartItem[] = [];
  for (const item of items) {
    const canonical = canonicalProductId(item.productId);
    const product = lookup(canonical);
    if (!product || !Number.isSafeInteger(item.quantity) || item.quantity < 1) continue;
    const tier = product.stemTiers?.find(option => option.label === item.selectedStems);
    if (product.stemTiers && !tier) continue;
    const color = product.colors?.find(option => option.label === item.selectedColor);
    const needsColor = product.colors && !color && (canonical !== item.productId || item.needsColor === true);
    if (product.colors && !color && !needsColor) continue;
    const base = priceCents(tier?.price ?? product.basePrice);
    if (base === null) continue;
    const addons = [...new Set(item.addons.map(addon => addon.id))].sort().flatMap(id => {
      const candidate = lookup(id);
      const addon = candidate && asChocolate(candidate);
      const cents = priceCents(addon?.price ?? null);
      return addon && cents !== null
        ? [{ id, name: addon.name, priceCents: cents, originalImage: securePhoto(addon.originalImage) }]
        : [];
    });
    const selection = {
      productId: product.id, quantity: item.quantity, selectedColor: color?.label,
      selectedStems: tier?.label, cardMessage: cardText(item.cardMessage), addons,
    };
    const line: CartItem = {
      ...selection, needsColor: needsColor ? true : undefined, cartKey: selectionKey(selection), productName: product.name,
      categoryLabel: product.categoryLabel, image: product.image,
      originalImage: securePhoto(product.originalImage), illustrationVariant: product.illustrationVariant,
      unitPriceCents: base + addons.reduce((sum, addon) => sum + addon.priceCents, 0),
    };
    const next = mergeCart(result, [line]);
    if (validTotal(next)) result.splice(0, result.length, ...next);
  }
  return result;
}

export function mergeCart(existing: CartItem[], incoming: CartItem[], migrating = false) {
  const merged = new Map(existing.map(item => [item.cartKey, item]));
  for (const item of incoming) {
    const previous = merged.get(item.cartKey);
    const previousQuantity = previous?.quantity ?? 0;
    const quantity = migrating ? Math.max(previousQuantity, item.quantity) : previousQuantity + item.quantity;
    merged.set(item.cartKey, { ...item, quantity });
  }
  return [...merged.values()];
}
