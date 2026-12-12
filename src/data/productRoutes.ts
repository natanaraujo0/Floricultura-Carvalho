import { indexedProductPath } from './seoMetadata';
import { canonicalProductId } from './catalogFeatures';

declare const __INDEXED_PRODUCT_IDS__: string[];
declare const __PRODUCT_TITLE_QUALIFIERS__: Record<string, string>;
export const productQualifier = (id: string) => __PRODUCT_TITLE_QUALIFIERS__[id];
const indexed = new Set(__INDEXED_PRODUCT_IDS__);

export function productHref(id: string) {
  id = canonicalProductId(id);
  return indexed.has(id) ? indexedProductPath(id) : '/?produto=' + encodeURIComponent(id);
}

export function requestedProductFromUrl(url: URL) {
  return url.pathname.match(/^\/produto\/([1-9]\d*)\/?$/u)?.[1] ?? url.searchParams.get('produto');
}

export function productFromUrl(url: URL) {
  const id = requestedProductFromUrl(url);
  return id === null ? null : canonicalProductId(id);
}
