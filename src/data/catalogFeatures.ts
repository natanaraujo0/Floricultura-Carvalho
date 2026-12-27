declare const __FEATURED_ALIASES__: Record<string, string>;
declare const __FEATURED_DEMO__: boolean;
export const catalogPublication = import.meta.env.VITE_CATALOG_PUBLICATION === '1';
export const featuredDemo = __FEATURED_DEMO__;
export const useFeaturedFlag = featuredDemo || catalogPublication || import.meta.env.VITE_CATALOG_BEST_SELLER_FIELD === '1';
const activeAliases: Record<string, string> = useFeaturedFlag ? __FEATURED_ALIASES__ : {};

export const migratedProductIds = Object.keys(activeAliases);
export const canonicalProductId = (id: string) => Object.hasOwn(activeAliases, id) ? activeAliases[id] : id;
