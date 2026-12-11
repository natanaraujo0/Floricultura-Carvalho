import React, { useMemo, useState } from 'react';
import { ChevronDown, SlidersHorizontal, Tag, X } from 'lucide-react';
import { CategoryId, Product } from '../types';
import { CATEGORIES, PRODUCTS } from '../data/catalog';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: Product[];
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
  products,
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
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const promoCount = useMemo(
    () => PRODUCTS.filter((p) => Boolean(p.isPromo)).length,
    []
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryId, number> = {
      todos: PRODUCTS.length,
      'mais-vendidos': PRODUCTS.filter((p) => p.isBestseller).length,
      botoes: PRODUCTS.filter((p) => p.category === 'botoes').length,
      buques: PRODUCTS.filter((p) => p.category === 'buques').length,
      'buques-especiais': PRODUCTS.filter((p) => p.category === 'buques-especiais').length,
      cestas: PRODUCTS.filter((p) => p.category === 'cestas').length,
      chocolates: PRODUCTS.filter((p) => p.category === 'chocolates').length,
      pelucias: PRODUCTS.filter((p) => p.category === 'pelucias').length,
    };
    return counts;
  }, []);

  const sortedProducts = useMemo(() => {
    const copy = [...products];
    if (sortBy === 'price-asc') {
      return copy.sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sortBy === 'price-desc') {
      return copy.sort((a, b) => b.basePrice - a.basePrice);
    }
    return copy;
  }, [products, sortBy]);

  const showGroupedSections =
    activeCategory === 'todos' && !promoOnly && !searchQuery.trim() && sortBy === 'featured';

  const groupedSections = useMemo(() => {
    if (!showGroupedSections) return [];
    const sectionOrder: Exclude<CategoryId, 'todos' | 'mais-vendidos'>[] = [
      'botoes',
      'buques',
      'buques-especiais',
      'cestas',
      'chocolates',
      'pelucias',
    ];
    return sectionOrder
      .map((catId) => {
        const meta = CATEGORIES.find((c) => c.id === catId);
        const items = sortedProducts.filter((p) => p.category === catId);
        return {
          id: catId,
          label: meta?.label ?? catId,
          items,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [showGroupedSections, sortedProducts]);

  const hasActiveFilters =
    activeCategory !== 'todos' || promoOnly || searchQuery.trim().length > 0;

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
              Exibindo {sortedProducts.length} de {PRODUCTS.length} produtos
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
              <span>Promoções ({promoCount})</span>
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
                <option value="price-asc">Menor preço</option>
                <option value="price-desc">Maior preço</option>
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
          {CATEGORIES.map((category) => {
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
                <span>{category.label}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    isSelected ? 'text-[#DFC5A0]' : 'text-[#6A7971]'
                  }`}
                >
                  {categoryCounts[category.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {sortedProducts.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#344C42]/14 bg-white px-6 py-10 text-center">
          <p className="font-display text-lg font-semibold text-[#22332B]">
            Nenhum produto encontrado
          </p>
          <p className="mt-1 text-xs text-[#4A5B52]">
            Tente buscar por outro nome ou limpe os filtros aplicados.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('todos');
              onPromoChange(false);
              onClearSearch();
            }}
            className="cursor-pointer mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[#2E5545] bg-white px-5 py-2 text-xs font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
          >
            Ver todos os produtos
          </button>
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
    </section>
  );
};
