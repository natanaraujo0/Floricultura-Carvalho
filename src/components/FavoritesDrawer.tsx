import { useCategoryLabel } from '../data/storeProfile';
import React, { useEffect } from 'react';
import { CatalogImage } from './CatalogImage';
import { ArrowRight, Heart, Trash2, X } from 'lucide-react';
import { Product } from '../types';
import { formatBRL } from '../data/catalog';
import { StudioIllustration } from './BotanicalVisuals';

interface FavoritesDrawerProps {
  isOpen: boolean;
  products: Product[];
  unavailableIds: string[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onRemoveFavorite: (productId: string) => void;
  onClearFavorites: () => void;
  onExploreCatalog: () => void;
}

export const FavoritesDrawer: React.FC<FavoritesDrawerProps> = ({
  isOpen,
  products,
  unavailableIds,
  onClose,
  onSelectProduct,
  onRemoveFavorite,
  onClearFavorites,
  onExploreCatalog,
}) => {
  const categoryLabel = useCategoryLabel();
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const savedCount = products.length + unavailableIds.length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="favorites-drawer-title"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#18241E]/60 backdrop-blur-[2px] transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#344C42]/15 bg-[#FAF8F5] text-[#22332B] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#DFC5A0]/25 bg-[#344C42] px-5 py-4">
          <div>
            <h2
              id="favorites-drawer-title"
              className="font-display text-xl font-semibold tracking-[-0.02em] text-white"
            >
              Meus favoritos
            </h2>
            <p className="mt-0.5 text-xs text-[#DFC5A0] tabular-nums">
              {savedCount}{' '}
              {savedCount === 1 ? 'produto salvo' : 'produtos salvos'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Meus favoritos"
            className="cursor-pointer flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFC5A0]/40 bg-[#2B4037] text-[#DFC5A0] transition-colors hover:bg-[#2E5545] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {savedCount === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#8A6838]/30 bg-white text-[#8A6838]">
                <Heart className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="font-display mt-4 text-xl font-semibold text-[#22332B]">
                Nenhum produto favoritado
              </p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#4A5B52]">
                Toque no ícone de coração nos produtos do catálogo para salvar os seus
                presentes preferidos aqui.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExploreCatalog();
                }}
                className="cursor-pointer mt-6 min-h-[44px] rounded-xl border border-[#2E5545] bg-white px-6 py-2.5 text-sm font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
              >
                Explorar coleção
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {unavailableIds.map(id => (
                <li key={id} className="flex items-center justify-between rounded-xl border border-[#8A6838]/20 bg-white p-3.5">
                  <span className="text-sm text-[#4A5B52]">Produto indisponível</span>
                  <button type="button" onClick={() => onRemoveFavorite(id)} className="cursor-pointer text-sm text-[#9E2430]">Remover</button>
                </li>
              ))}
              {products.map((product) => {
                const isChocolate = product.category === 'chocolates';

                return (
                  <li
                    key={product.id}
                    className="flex gap-3.5 rounded-xl border border-[#8A6838]/20 bg-white p-3.5"
                  >
                    {/* Thumbnail reusing catalog asset */}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProduct(product);
                      }}
                      aria-label={`Ver ${product.name}`}
                      className={`cursor-pointer h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#8A6838]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                        isChocolate ? 'bg-white p-1.5' : 'bg-[#FAF8F5]'
                      }`}
                    >
                      {product.image ? (
                        <CatalogImage
                          src={product.image}
                          original={product.originalImage}
                          loading="lazy"
                          decoding="async"
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full ${
                            isChocolate ? 'object-contain' : 'object-cover'
                          }`}
                        />
                      ) : product.illustrationVariant ? (
                        <StudioIllustration variant={product.illustrationVariant} />
                      ) : null}
                    </button>

                    {/* Info + Actions */}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#8A6838]">
                        {categoryLabel(product.categoryLabel)}
                      </p>

                      <h3 className="font-display mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[#22332B]">
                        {product.name}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5">
                        {product.priceFrom && (
                          <span className="text-[11px] text-[#5A6B62]">A partir de</span>
                        )}
                        <span className="tabular-nums text-[15px] font-semibold text-[#2E5545]">
                          {formatBRL(product.basePrice)}
                        </span>
                        {product.originalPrice && (
                          <span className="tabular-nums text-xs text-[#7D8A82] line-through">
                            {formatBRL(product.originalPrice)}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(product);
                          }}
                          className="cursor-pointer inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2E5545] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#234336] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] whitespace-nowrap"
                        >
                          <span>Ver produto</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(product.id)}
                          aria-label={`Remover ${product.name} dos favoritos`}
                          className="cursor-pointer inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-[#344C42]/18 bg-[#FAF8F5] px-3 text-xs font-medium text-[#5A6B62] transition-colors hover:border-[#9E2430]/35 hover:bg-[#FDF0F2] hover:text-[#9E2430] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Remover</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Drawer Footer */}
        {savedCount > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-[#DFC5A0]/25 bg-[#344C42] px-5 py-3.5">
            <span className="text-xs text-[#DFC5A0]">
              Salvos neste navegador
            </span>
            <button
              type="button"
              onClick={onClearFavorites}
              className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#DFC5A0] transition-colors hover:bg-[#2B4037] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0]"
            >
              Limpar favoritos
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
