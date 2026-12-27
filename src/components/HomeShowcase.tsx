import { useCategoryLabel } from '../data/storeProfile';
import React from 'react';
import { CategoryId, Product } from '../types';
import { STOREFRONT_CATEGORIES } from '../data/catalog';
import { CatalogImage } from './CatalogImage';
import { ProductCard } from './ProductCard';

interface HomeShowcaseProps {
  activeCategory: CategoryId;
  products: Product[];
  bestsellers: Product[];
  showBestsellers: boolean;
  favoriteIds: string[];
  onToggleFavorite: (productId: string) => void;
  onSelectCategory: (category: CategoryId) => void;
  onSelectProduct: (product: Product) => void;
}

export const HomeShowcase: React.FC<HomeShowcaseProps> = ({
  activeCategory,
  products,
  bestsellers,
  showBestsellers,
  favoriteIds,
  onToggleFavorite,
  onSelectCategory,
  onSelectProduct,
}) => {
  const categoryLabel = useCategoryLabel();
  const groups = STOREFRONT_CATEGORIES.flatMap(category => {
    const cover = category.id === 'mais-vendidos'
      ? bestsellers[0]
      : products.find(product => product.category === category.id);
    return cover ? [{ ...category, cover }] : [];
  });
  return (
    <>
      {/* "Encontre o presente perfeito" — Standardized Circular Categories */}
      {groups.length > 0 && <section className="border-b border-[#344C42]/10 bg-[#FAF8F5] py-4 sm:py-5">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-center text-base font-semibold text-[#8A6838] sm:text-lg">
            Encontre o presente perfeito
          </h2>

          <div className="mt-3.5 flex flex-wrap items-start justify-center gap-3.5 sm:gap-5 lg:gap-8">
            {groups.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="group cursor-pointer flex w-[76px] flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] rounded-xl py-1 sm:w-[88px]"
                >
                  <span
                    className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 transition-colors duration-150 ${
                      (cat.id === 'chocolates') ? 'bg-white p-1.5' : 'bg-white'
                    } ${
                      isSelected
                        ? 'border-[#8A6838] ring-2 ring-[#DFC5A0]/70'
                        : 'border-[#8A6838]/30 group-hover:border-[#8A6838]'
                    }`}
                  >
                    <CatalogImage
                      src={cat.cover.image}
                      original={cat.cover.originalImage}
                      loading="lazy"
                      alt={categoryLabel(cat.label)}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`h-full w-full transition-transform duration-200 group-hover:scale-105 ${
                        (cat.id === 'chocolates')
                          ? 'object-contain'
                          : (cat.id === 'botoes' || cat.id === 'mais-vendidos')
                            ? 'object-cover object-[50%_28%]'
                            : 'object-cover object-center'
                      }`}
                    />
                  </span>

                  <span
                    className={`mt-1.5 text-xs leading-tight transition-colors ${
                      isSelected
                        ? 'font-semibold text-[#2E5545]'
                        : 'font-medium text-[#22332B] group-hover:text-[#2E5545]'
                    }`}
                  >
                    {categoryLabel(cat.label)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>}

      {/* Initial 4-Product Bestsellers Showcase */}
      {showBestsellers && bestsellers.length > 0 && <section className="border-b border-[#344C42]/10 bg-[#FAF8F5] py-5 sm:py-6">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 border-b border-[#8A6838]/25 pb-2.5">
            <h2 className="font-display text-lg font-semibold text-[#8A6838] sm:text-xl">
              Mais vendidos
            </h2>

            <button
              type="button"
              onClick={() => onSelectCategory('mais-vendidos')}
              className="cursor-pointer inline-flex min-h-[40px] items-center rounded-xl border border-[#2E5545]/40 bg-white px-4 py-1.5 text-xs font-medium text-[#2E5545] transition-colors hover:border-[#2E5545] hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] whitespace-nowrap"
            >
              Ver todos
            </button>
          </div>

          <div className="catalog-cards-grid mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {bestsellers.map((product) => (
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
      </section>}
    </>
  );
};
