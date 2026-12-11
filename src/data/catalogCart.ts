import type { CartItem, Product } from '../types';
import { asChocolate, isProductId } from './catalog';

export function readCart(key: string): CartItem[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(item => item && isProductId(item.productId) && typeof item.cartKey === 'string'
      && Number.isSafeInteger(item.quantity) && item.quantity > 0 && Array.isArray(item.addons));
  } catch {
    return [];
  }
}

export function cartIds(items: CartItem[]): string[] {
  return items.flatMap(item => [item.productId, ...item.addons.map(addon => addon?.id)]);
}

export function reconcileCart(items: CartItem[], lookup: (id: string) => Product | undefined): CartItem[] {
  return items.flatMap(item => {
    const product = lookup(item.productId);
    if (!product || product.basePrice === null) return [];
    const tier = product.stemTiers?.find(option => option.label === item.selectedStems);
    if (product.stemTiers && !tier) return [];
    if (product.colors && !product.colors.some(option => option.label === item.selectedColor)) return [];
    const addons = item.addons.flatMap(entry => {
      const product = entry && lookup(entry.id);
      const addon = product && asChocolate(product);
      return addon ? [{ id: addon.id, name: addon.name, price: addon.price }] : [];
    });
    const cents = Math.round((tier?.price ?? product.basePrice) * 100)
      + addons.reduce((sum, addon) => sum + Math.round(addon.price * 100), 0);
    if (!Number.isSafeInteger(cents * item.quantity)) return [];
    return [{ ...item, addons, unitPrice: cents / 100, productName: product.name,
      categoryLabel: product.categoryLabel, image: product.image, originalImage: product.originalImage }];
  });
}
