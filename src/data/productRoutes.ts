import { indexedProductPath } from './seoMetadata';

declare const __INDEXED_PRODUCT_IDS__: string[];
declare const __PRODUCT_TITLE_QUALIFIERS__: Record<string, string>;
export const productQualifier = (id: string) => __PRODUCT_TITLE_QUALIFIERS__[id];
const indexed = new Set(__INDEXED_PRODUCT_IDS__);

export function productHref(id: string) {
  return indexed.has(id) ? indexedProductPath(id) : '/?produto=' + encodeURIComponent(id);
}

export function productFromUrl(url: URL) {
  return url.pathname.match(/^\/produto\/([1-9]\d*)\/?$/u)?.[1] ?? url.searchParams.get('produto');
}
