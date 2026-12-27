import { useEffect, useState } from 'react';
import { catalogRepository, catalogTerm, HOME_CATEGORIES, PAGE_SIZE } from './catalogRepository';
import { catalogPublication } from './catalogFeatures';
import type { CategoryId, ChocolateAddon, Product } from '../types';

export function useCatalog(visible: boolean, category: CategoryId, search: string, promoOnly: boolean, suggest: boolean) {
  const [home, setHome] = useState<Product[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [homeStatus, setHomeStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [listAll, setListAll] = useState(false);
  const [retry, setRetry] = useState(0);
  const [found, setFound] = useState({ key: '', products: [] as Product[], hasMore: false, error: false, count: 0 });
  const [request, setRequest] = useState({ key: '', count: PAGE_SIZE });
  const [settled, setSettled] = useState('');
  const [chocolates, setChocolates] = useState<ChocolateAddon[]>([]);
  const term = catalogTerm(search);
  const promoUnavailable = promoOnly && !catalogPublication;
  const key = JSON.stringify([category, term, promoOnly]);
  const count = request.key === key ? request.count : PAGE_SIZE;
  const grouped = category === 'todos' && !listAll && !term && !promoOnly;

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(term), term ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    Promise.allSettled(HOME_CATEGORIES.map(id => catalogRepository.preview(id))).then(pages => {
      if (!active) return;
      setHome(HOME_CATEGORIES.filter(id => id !== 'mais-vendidos').flatMap(id => catalogRepository.cachedPreview(id)));
      setBestsellers(catalogRepository.cachedPreview('mais-vendidos'));
      setHomeStatus(pages.some(page => page.status === 'rejected') ? 'error' : 'ready');
    });
    return () => { active = false; };
  }, [visible, retry]);

  useEffect(() => {
    if (!visible || grouped || promoUnavailable || settled !== term) return;
    let active = true;
    catalogRepository.page(category, term, count, promoOnly).then(page => {
      if (active) setFound({ key, ...page, error: false, count });
    }).catch(() => {
      if (active) setFound(previous => ({
        key, products: previous.key === key ? previous.products : [], hasMore: false, error: true, count,
      }));
    });
    return () => { active = false; };
  }, [visible, grouped, promoOnly, promoUnavailable, settled, term, category, count, key, retry]);

  useEffect(() => {
    if (!suggest) return;
    let active = true;
    catalogRepository.suggestions().then(items => {
      if (active) setChocolates(items);
    }).catch(() => { if (active) setChocolates([]); });
    return () => { active = false; };
  }, [suggest]);

  const products = promoUnavailable ? [] : grouped ? home : found.key === key
    ? (promoOnly ? found.products.filter(product => product.isPromo) : found.products) : [];
  return {
    home, bestsellers, homeReady: homeStatus !== 'loading', grouped, products, listAll, chocolates,
    availableCategories: [...new Set([...home, ...products].map(product => product.category))],
    unavailable: !promoUnavailable && (grouped ? homeStatus === 'error' : found.key === key && found.error),
    loading: !promoUnavailable && (grouped ? homeStatus === 'loading' : found.key !== key || found.count !== count),
    hasMore: !promoUnavailable && !grouped && found.key === key && found.hasMore,
    loadMore: () => setRequest({ key, count: count + PAGE_SIZE }),
    retry: () => setRetry(value => value + 1),
    showAll: () => setListAll(true),
    resetView: () => { setListAll(false); setRequest({ key: '', count: PAGE_SIZE }); },
  };
}
