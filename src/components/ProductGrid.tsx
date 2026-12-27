import { useCategoryLabel } from '../data/storeProfile';
import React, { useMemo, useState } from 'react';
import { ChevronDown, SlidersHorizontal, Tag, X } from 'lucide-react';
import { CategoryId, Product } from '../types';
import { CATEGORIES, STOREFRONT_CATEGORIES } from '../data/catalog';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: Product[];
  grouped: boolean;
  listAll: boolean;
  availableCategories: CategoryId[];
  loading: boolean;
  unavailable: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  onListAll: () => void;
  activeCategory: CategoryId;
  promoOnly: boolean;
  searchQuery: string;
  favoriteIds: string[];
  onToggleFavorite: (productId: string) => void;
  onCategoryChange: (category: CategoryId) => void;
  onPromoChange: (promoOnly: boolean) => void;
  onClearSearch: () => void;
  onSelectProduct: (product: Product) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';

export const ProductGrid: React.FC<ProductGridProps> = ({
  products, grouped, listAll, availableCategories, loading, unavailable, hasMore, onLoadMore, onRetry, onListAll,
  activeCategory,
  promoOnly,
  searchQuery,
  favoriteIds,
  onToggleFavorite,
  onCategoryChange,
  onPromoChange,
  onClearSearch,
  onSelectProduct,
}) => {
  const categoryLabel = useCategoryLabel();
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const sortedProducts = useMemo(() => {
    const copy = [...products];
    if (sortBy === 'price-asc') {
      return copy.sort((a, b) => (a.basePrice ?? Infinity) - (b.basePrice ?? Infinity));
    }
    if (sortBy === 'price-desc') {
      return copy.sort((a, b) => (b.basePrice ?? -Infinity) - (a.basePrice ?? -Infinity));
    }
    return copy;
  }, [products, sortBy]);

  const groupedSections = grouped ? STOREFRONT_CATEGORIES
    .filter(category => category.id !== 'mais-vendidos')
    .map(category => ({ ...category, items: sortedProducts.filter(product => product.category === category.id) }))
    .filter(group => group.items.length > 0) : [];
  const showGroupedSections = grouped;

  const hasActiveFilters =
    listAll || activeCategory !== 'todos' || promoOnly || searchQuery.trim().length > 0;

  return (
    <section
      id="catalogo"
      className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6"
    >
      {/* Title + Compact Filter & Sort Toolbar (Replaces Vertical Sidebar) */}
      <div className="flex flex-col gap-3 border-b border-[#8A6838]/25 pb-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#8A6838] sm:text-2xl">
              Coleção completa
            </h2>
            <p className="mt-0.5 text-xs text-[#4A5B52] tabular-nums">
              {sortedProducts.length} {sortedProducts.length === 1 ? 'produto exibido' : 'produtos exibidos'}
              {searchQuery.trim() ? ` para "${searchQuery.trim()}"` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  onCategoryChange('todos');
                  onPromoChange(false);
                  onClearSearch();
                }}
                className="cursor-pointer inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#344C42]/30 bg-white px-3.5 text-xs font-medium text-[#2E5545] transition-colors hover:border-[#2E5545] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Limpar filtros</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onPromoChange(!promoOnly)}
              aria-pressed={promoOnly}
              className={`cursor-pointer inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] whitespace-nowrap ${
                promoOnly
                  ? 'border-[#8A6838] bg-[#DFC5A0]/30 text-[#22332B]'
                  : 'border-[#344C42]/30 bg-white text-[#2E5545] hover:border-[#8A6838]'
              }`}
            >
              <Tag className="h-3.5 w-3.5 text-[#8A6838]" aria-hidden="true" />
              <span>Promoções</span>
            </button>

            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8A6838]"
                aria-hidden="true"
              />
              <select
                aria-label="Ordenar produtos"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="cursor-pointer min-h-[44px] appearance-none rounded-xl border border-[#344C42]/30 bg-white py-2 pr-9 pl-8 text-xs font-medium text-[#22332B] transition-colors hover:border-[#2E5545] focus:border-[#2E5545] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
              >
                <option value="featured">Destaques</option>
                <option value="price-asc">Menor preço entre exibidos</option>
                <option value="price-desc">Maior preço entre exibidos</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8A6838]"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Compact Horizontal Category Filter Strip */}
        <div
          role="tablist"
          aria-label="Filtrar por categoria"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
        >
          {CATEGORIES.filter(category => !['baloes', 'cestas-cafe'].includes(category.id) || availableCategories.includes(category.id)).map((category) => {
            const isSelected = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onCategoryChange(category.id)}
                className={`cursor-pointer inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                  isSelected
                    ? 'border-[#2E5545] bg-[#2E5545] text-white'
                    : 'border-[#344C42]/18 bg-white text-[#22332B] hover:border-[#2E5545]/50 hover:text-[#2E5545]'
                }`}
              >
                <span>{categoryLabel(category.label)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {sortedProducts.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#344C42]/14 bg-white px-6 py-10 text-center">
          <p className="font-display text-lg font-semibold text-[#22332B]">
            {loading ? 'Carregando produtos…' : unavailable ? 'Catálogo temporariamente indisponível' : promoOnly ? 'Nenhuma promoção disponível' : 'Nenhum produto encontrado'}
          </p>
          <p className="mt-1 text-xs text-[#4A5B52]">
            {unavailable ? 'Tente novamente em instantes.' : !loading && !promoOnly ? 'Tente buscar por outro nome ou limpe os filtros aplicados.' : null}
          </p>
          {!loading && <button
            type="button"
            onClick={() => {
              if (unavailable) { onRetry(); return; }
              onCategoryChange('todos');
              onPromoChange(false);
              onClearSearch();
            }}
            className="cursor-pointer mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[#2E5545] bg-white px-5 py-2 text-xs font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
          >
            {unavailable ? 'Tentar novamente' : 'Ver todos os produtos'}
          </button>}
        </div>
      ) : showGroupedSections ? (
        <div className="mt-5 space-y-6">
          {groupedSections.map((group) => (
            <div key={group.id}>
              <div className="flex items-center justify-between border-b border-[#8A6838]/25 pb-2">
                <h3 className="font-display text-lg font-semibold text-[#8A6838]">
                  {group.label}
                </h3>
                <button
                  type="button"
                  onClick={() => onCategoryChange(group.id)}
                  className="cursor-pointer inline-flex min-h-[36px] items-center rounded-xl border border-[#344C42]/25 bg-white px-3.5 text-xs font-medium text-[#2E5545] transition-colors hover:border-[#2E5545] hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
                >
                  Ver todos
                </button>
              </div>

              <div className="catalog-cards-grid mt-3.5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {group.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFavorite={favoriteIds.includes(product.id)}
                    onToggleFavorite={onToggleFavorite}
                    onSelect={onSelectProduct}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="catalog-cards-grid mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {sortedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favoriteIds.includes(product.id)}
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
      {sortedProducts.length > 0 && (unavailable || hasMore || grouped) && (
        <div className="mt-5 text-center">
          <button type="button" disabled={loading} onClick={unavailable ? onRetry : grouped ? onListAll : onLoadMore} className="inline-flex min-h-[44px] items-center rounded-xl border border-[#2E5545] bg-white px-5 text-sm font-medium text-[#2E5545] disabled:opacity-60">
            {loading ? 'Carregando…' : unavailable ? 'Tentar novamente' : grouped ? 'Ver coleção completa' : 'Carregar mais produtos'}
          </button>
        </div>
      )}
    </section>
  );
};
