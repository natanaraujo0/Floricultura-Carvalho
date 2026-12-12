import React, { useState } from 'react';
import { CatalogImage } from './CatalogImage';
import { Check, Heart, Share2, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { formatBRL } from '../data/catalog';
import { productHref } from '../data/productRoutes';
import { StudioIllustration } from './BotanicalVisuals';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isFavorite,
  onToggleFavorite,
  onSelect,
}) => {
  const [copiedShare, setCopiedShare] = useState(false);
  const isChocolate = product.category === 'chocolates';
  const useTopFocus = product.category === 'botoes';

  const handleQuickShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const shareUrl = new URL(productHref(product.id), window.location.origin).href;

      if (navigator.share) {
        await navigator.share({
          title: `${product.name} — Floricultura Carvalho`,
          text: `${product.name} (${formatBRL(product.basePrice)})`,
          url: shareUrl,
        });
        return;
      }

      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Ignore user cancel or clipboard errors
    }
  };

  return (
    <article
      onClick={() => onSelect(product)}
      className="group flex h-full w-full min-w-0 cursor-pointer flex-col rounded-xl border border-[#8A6838]/20 bg-white p-2.5 transition-all duration-150 hover:border-[#8A6838]/55 hover:shadow-sm"
    >
      {/* Standardized Square Product Image with Discreet Favorite & Share Controls */}
      <div
        className={`relative aspect-square w-full shrink-0 overflow-hidden rounded-lg ${
          isChocolate ? 'bg-white p-2' : 'bg-[#FAF8F5]'
        }`}
      >
        {product.image || !product.illustrationVariant ? (
          <CatalogImage
            src={product.image}
            original={product.originalImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={`organic-ease h-full w-full transition-transform duration-300 group-hover:scale-[1.03] ${
              isChocolate
                ? 'object-contain'
                : useTopFocus
                  ? 'object-cover object-[50%_28%]'
                  : 'object-cover object-center'
            }`}
          />
        ) : product.illustrationVariant ? (
          <StudioIllustration
            variant={product.illustrationVariant}
            className="organic-ease h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : null}

        {product.isFeatured && (
          <span className="pointer-events-none absolute top-1 left-1 z-10 whitespace-nowrap rounded bg-[#EAB308] px-1 py-0.5 text-[10px] font-bold leading-tight text-[#302000] min-[360px]:px-1.5 sm:top-2 sm:left-2 sm:px-2 sm:text-[11px]">
            <span aria-hidden="true">★ </span>DESTAQUE
          </span>
        )}

        {/* Discreet Favorite & Share Quick Controls */}
        <div className={`absolute top-2 right-2 flex items-center gap-1.5 ${product.isFeatured ? "max-sm:flex-col max-[359px]:right-1" : ""}`}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(product.id);
            }}
            aria-pressed={isFavorite}
            aria-label={
              isFavorite
                ? `Remover ${product.name} dos favoritos`
                : `Favoritar ${product.name}`
            }
            title={isFavorite ? 'Salvo nos favoritos' : 'Favoritar'}
            className={`cursor-pointer flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
              isFavorite
                ? 'border-[#B83B4E]/35 text-[#B83B4E]'
                : 'border-[#8A6838]/25 text-[#8A6838] hover:border-[#8A6838] hover:text-[#2E5545]'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${isFavorite ? 'fill-[#B83B4E]' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={handleQuickShare}
            aria-label={`Compartilhar ${product.name}`}
            title={copiedShare ? 'Link copiado!' : 'Compartilhar produto'}
            className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-full border border-[#8A6838]/25 bg-white/95 text-[#8A6838] transition-colors hover:border-[#8A6838] hover:text-[#2E5545] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
          >
            {copiedShare ? (
              <Check className="h-3.5 w-3.5 text-[#16803D]" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Standardized Title, Aligned Price Block & Bottom-Aligned Buy CTA */}
      <div className="flex flex-1 flex-col pt-2.5">
        <h3 className="font-display line-clamp-2 h-[2.5rem] text-[15px] font-semibold leading-[1.25rem] tracking-[-0.01em] text-[#22332B] transition-colors group-hover:text-[#2E5545]">
          <a
            href={productHref(product.id)}
            onClick={event => {
              event.stopPropagation();
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onSelect(product);
            }}
            className="focus-visible:underline focus-visible:underline-offset-4"
          >
            {product.name}
          </a>
        </h3>

        <div className="mt-2 flex min-h-[42px] flex-col justify-end">
          <span
            aria-hidden={!product.priceFrom}
            className="block h-4 text-[11px] leading-4 text-[#5A6B62]"
          >
            {product.priceFrom ? 'A partir de' : '\u00A0'}
          </span>
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="tabular-nums whitespace-nowrap text-[15px] font-semibold leading-tight text-[#22332B] sm:text-base">
              {formatBRL(product.basePrice)}
            </span>
            {product.originalPrice && (
              <span className="tabular-nums whitespace-nowrap text-[11px] leading-tight text-[#7D8A82] line-through sm:text-xs">
                {formatBRL(product.originalPrice)}
              </span>
            )}
          </div>
        </div>

        <div className="mt-auto pt-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(product);
            }}
            className="cursor-pointer flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E5545] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#234336] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{product.basePrice === null ? 'Ver detalhes' : 'Comprar'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
