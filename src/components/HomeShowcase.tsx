import React from 'react';
import { CategoryId, Product } from '../types';
import { PRODUCTS } from '../data/catalog';
import { ProductCard } from './ProductCard';

interface HomeShowcaseProps {
  activeCategory: CategoryId;
  favoriteIds: string[];
  onToggleFavorite: (productId: string) => void;
  onSelectCategory: (category: CategoryId) => void;
  onSelectProduct: (product: Product) => void;
}

interface CircularCategoryItem {
  id: CategoryId;
  label: string;
  image: string;
  isContain?: boolean;
  topFocus?: boolean;
}

const CIRCULAR_CATEGORIES: CircularCategoryItem[] = [
  {
    id: 'mais-vendidos',
    label: 'Mais vendidos',
    image: '/assets/products/buque_coloridas_dourado.png',
    topFocus: true,
  },
  {
    id: 'botoes',
    label: 'Botões de flores',
    image: '/assets/products/botao_rosas_vermelhas.png',
    topFocus: true,
  },
  {
    id: 'buques',
    label: 'Buquês',
    image: '/assets/products/buque_rosas_classico.png',
  },
  {
    id: 'buques-especiais',
    label: 'Buquês especiais',
    image: '/assets/products/buque_vermelho_elegante.png',
  },
  {
    id: 'cestas',
    label: 'Cestas',
    image: '/src/assets/images/cesta_cafe_manha_1796958548458.jpg',
  },
  {
    id: 'chocolates',
    label: 'Chocolates',
    image: '/src/assets/images/choc_viermon_especial_hd_1796958545879.jpg',
    isContain: true,
  },
  {
    id: 'pelucias',
    label: 'Pelúcias',
    image: '/src/assets/images/pelucia_urso_carinho_1796958548442.jpg',
  },
];

const TOP_BESTSELLERS = PRODUCTS.filter((p) => p.isBestseller).slice(0, 4);

export const HomeShowcase: React.FC<HomeShowcaseProps> = ({
  activeCategory,
  favoriteIds,
  onToggleFavorite,
  onSelectCategory,
  onSelectProduct,
}) => {
  return (
    <>
      {/* "Encontre o presente perfeito" — Standardized Circular Categories */}
      <section className="border-b border-[#344C42]/10 bg-[#FAF8F5] py-4 sm:py-5">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-center text-base font-semibold text-[#8A6838] sm:text-lg">
            Encontre o presente perfeito
          </h2>

          <div className="mt-3.5 flex flex-wrap items-start justify-center gap-3.5 sm:gap-5 lg:gap-8">
            {CIRCULAR_CATEGORIES.map((cat) => {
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
                      cat.isContain ? 'bg-white p-1.5' : 'bg-white'
                    } ${
                      isSelected
                        ? 'border-[#8A6838] ring-2 ring-[#DFC5A0]/70'
                        : 'border-[#8A6838]/30 group-hover:border-[#8A6838]'
                    }`}
                  >
                    <img
                      src={cat.image}
                      alt={cat.label}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`h-full w-full transition-transform duration-200 group-hover:scale-105 ${
                        cat.isContain
                          ? 'object-contain'
                          : cat.topFocus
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
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Initial 4-Product Bestsellers Showcase */}
      <section className="border-b border-[#344C42]/10 bg-[#FAF8F5] py-5 sm:py-6">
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
            {TOP_BESTSELLERS.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorite={favoriteIds.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectProduct}
                eagerImage
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
