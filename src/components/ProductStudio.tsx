import React, { useMemo, useState } from 'react';
import { CatalogImage } from './CatalogImage';
import {
  Check,
  ChevronRight,
  Copy,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { CartItem, CategoryId, ChocolateAddon, Product } from '../types';
import { formatBRL } from '../data/catalog';
import { StudioIllustration } from './BotanicalVisuals';

interface ProductStudioProps {
  product: Product;
  chocolateAddons: ChocolateAddon[];
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBack: () => void;
  onNavigateCategory: (category: CategoryId) => void;
  onAddToCart: (item: CartItem) => void;
}

export const ProductStudio: React.FC<ProductStudioProps> = ({
  product,
  chocolateAddons,
  isFavorite,
  onToggleFavorite,
  onBack,
  onNavigateCategory,
  onAddToCart,
}) => {
  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors?.find(color => color.id === 'vermelha')?.label ?? ''
  );
  const [selectedStemCount, setSelectedStemCount] = useState<number>(
    product.stemTiers?.[2]?.count ?? product.stemTiers?.[0]?.count ?? 0
  );
  const [cardMessage, setCardMessage] = useState<string>('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

  const selectedTier = useMemo(() => {
    if (!product.stemTiers || product.stemTiers.length === 0) return undefined;
    return (
      product.stemTiers.find((t) => t.count === selectedStemCount) ??
      product.stemTiers[0]
    );
  }, [product.stemTiers, selectedStemCount]);

  const baseUnitPrice = selectedTier ? selectedTier.price : product.basePrice;

  const activeAddons = useMemo(
    () => chocolateAddons.filter((addon) => selectedAddons.includes(addon.id)),
    [chocolateAddons, selectedAddons]
  );

  const addonsTotal = useMemo(
    () => activeAddons.reduce((sum, addon) => sum + addon.price, 0),
    [activeAddons]
  );

  const unitPriceWithAddons = baseUnitPrice === null ? null : (Math.round(baseUnitPrice * 100) + Math.round(addonsTotal * 100)) / 100;
  const totalPrice = unitPriceWithAddons === null ? null : Math.round(unitPriceWithAddons * 100) * quantity / 100;

  const toggleAddon = (addonId: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  };

  const handleAdd = () => {
    if (unitPriceWithAddons === null) return;
    const trimmedMessage = cardMessage.trim();
    const addonKey = [...selectedAddons].sort().join(',');
    const cartKey = [
      product.id,
      selectedColor || 'padrao',
      selectedTier?.label || 'unico',
      addonKey || 'sem-adicional',
      trimmedMessage || 'sem-cartao',
    ].join('|');

    onAddToCart({
      cartKey,
      productId: product.id,
      productName: product.name,
      categoryLabel: product.categoryLabel,
      image: product.image,
      originalImage: product.originalImage,
      illustrationVariant: product.illustrationVariant,
      selectedColor: selectedColor || undefined,
      selectedStems: selectedTier?.label,
      cardMessage: trimmedMessage || undefined,
      addons: activeAddons.map((a) => ({
        id: a.id,
        name: a.name,
        price: a.price,
      })),
      unitPrice: unitPriceWithAddons,
      quantity,
    });
  };

  const showChocolateUpsell = (product.category === 'buques' || product.category === 'buques-especiais') && chocolateAddons.length > 0;

  const productShareUrl = useMemo(() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('produto', product.id);
      return url.toString();
    } catch {
      return '';
    }
  }, [product.id]);

  const shareText = `Olha esse presente na Floricultura Carvalho: ${product.name} (${formatBRL(unitPriceWithAddons)})`;

  const handleCopyProductLink = async () => {
    try {
      await navigator.clipboard.writeText(productShareUrl || window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      setLinkCopied(false);
    }
  };

  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productShareUrl)}`;
  const twitterShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(productShareUrl)}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${productShareUrl}`)}`;

  return (
    <section className="pdp-section mx-auto w-full max-w-[1280px] px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      {/* Breadcrumb Navigation: Início > Categoria > Produto */}
      <nav
        aria-label="Navegação do produto"
        className="mb-4 flex min-w-0 items-center gap-1.5 overflow-hidden border-b border-[#8A6838]/20 pb-3 text-xs text-[#5A6B62]"
      >
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer shrink-0 rounded-lg px-1.5 py-1 font-medium text-[#2E5545] transition-colors hover:bg-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
        >
          Início
        </button>

        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8A6838]" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onNavigateCategory(product.category)}
          className="cursor-pointer shrink-0 rounded-lg px-1.5 py-1 font-medium text-[#2E5545] transition-colors hover:bg-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
        >
          {product.categoryLabel}
        </button>

        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8A6838]" aria-hidden="true" />

        <span className="truncate font-medium text-[#22332B]" title={product.name}>
          {product.name}
        </span>
      </nav>

      {/* Two-Column CSS Grid from 640px+: 45% Photo Left / 55% Info Right */}
      <div className="pdp-grid grid grid-cols-1 items-start gap-5 sm:grid-cols-[45fr_55fr] sm:gap-6 lg:gap-8">
        {/* Left Column (45%): Capped max 450px x 500px Uncropped Photograph */}
        <div className="pdp-photo-col min-w-0">
          <div className="pdp-photo-frame">
            {product.detailImage || !product.illustrationVariant ? (
              <CatalogImage
                src={product.detailImage}
                original={product.originalImage}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="pdp-photo-img"
              />
            ) : product.illustrationVariant ? (
              <StudioIllustration
                variant={product.illustrationVariant}
                className="max-h-[420px] w-full max-w-[380px]"
              />
            ) : null}
          </div>
        </div>

        {/* Right Column (55%): Product Name Aligned with Photo Top, Info, Personalization & Actions */}
        <div className="min-w-0">
          <h1 className="font-display text-balance mt-0 text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-[#22332B] sm:text-3xl">
            {product.name}
          </h1>

          {/* Availability & Discreet Favorite / Share Row */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#2E5545]">
              {product.categoryLabel}
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleFavorite}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar como favorito'}
                title={isFavorite ? 'Salvo nos favoritos' : 'Salvar como favorito'}
                className={`cursor-pointer inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                  isFavorite
                    ? 'border-[#B83B4E]/35 bg-[#FDF0F2] text-[#9E2430]'
                    : 'border-[#8A6838]/25 bg-white text-[#8A6838] hover:border-[#8A6838] hover:text-[#2E5545]'
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${isFavorite ? 'fill-[#B83B4E] text-[#B83B4E]' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">
                  {isFavorite ? 'Favorito' : 'Favoritar'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyProductLink}
                aria-label="Copiar link do produto"
                title="Copiar link do produto"
                className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-xl border border-[#8A6838]/25 bg-white text-[#8A6838] transition-colors hover:border-[#8A6838] hover:text-[#2E5545] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
              >
                {linkCopied ? (
                  <Check className="h-3.5 w-3.5 text-[#16803D]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              <a
                href={facebookShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Compartilhar no Facebook"
                title="Compartilhar no Facebook"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#8A6838]/25 bg-white text-[#8A6838] transition-colors hover:border-[#8A6838] hover:text-[#2E5545]"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9Z" />
                </svg>
              </a>

              <a
                href={twitterShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Compartilhar no Twitter"
                title="Compartilhar no Twitter"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#8A6838]/25 bg-white text-[#8A6838] transition-colors hover:border-[#8A6838] hover:text-[#2E5545]"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M21.5 6.6c-.7.3-1.4.5-2.2.6.8-.5 1.4-1.2 1.7-2.1-.7.4-1.6.8-2.4.9-.7-.7-1.7-1.2-2.8-1.2-2.1 0-3.8 1.7-3.8 3.8 0 .3 0 .6.1.9-3.2-.2-6-1.7-7.9-4-.3.6-.5 1.2-.5 1.9 0 1.3.7 2.5 1.7 3.2-.6 0-1.2-.2-1.7-.5v.1c0 1.8 1.3 3.4 3.1 3.7-.3.1-.7.1-1 .1-.2 0-.5 0-.7-.1.5 1.5 1.9 2.6 3.6 2.7-1.3 1-2.9 1.6-4.7 1.6-.3 0-.6 0-.9-.1 1.7 1.1 3.7 1.7 5.9 1.7 7 0 10.9-5.8 10.9-10.9v-.5c.7-.5 1.4-1.2 1.9-2Z" />
                </svg>
              </a>

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Compartilhar no WhatsApp"
                title="Compartilhar no WhatsApp"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#344C42]/18 bg-white text-[#4A5B52] transition-colors hover:border-[#16803D] hover:text-[#16803D]"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.5 7.5 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.3-.4v-.4c0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3Z" />
                </svg>
              </a>

              {linkCopied && (
                <span className="text-[11px] font-medium text-[#16803D]">
                  Link copiado!
                </span>
              )}
            </div>
          </div>

          {/* Price & Promo Price */}
          <div className="mt-3 flex flex-wrap items-baseline gap-2.5 border-b border-[#344C42]/12 pb-3">
            {product.priceFrom && !selectedTier && (
              <span className="text-xs text-[#5A6B62]">A partir de</span>
            )}
            <span className="tabular-nums text-2xl font-semibold text-[#22332B] sm:text-3xl">
              {formatBRL(unitPriceWithAddons)}
            </span>
            {product.originalPrice && !selectedTier && (
              <span className="tabular-nums text-sm text-[#7D8A82] line-through">
                {formatBRL(product.originalPrice)}
              </span>
            )}
            {addonsTotal > 0 && (
              <span className="text-xs text-[#5A6B62]">
                (inclui {formatBRL(addonsTotal)} em chocolates)
              </span>
            )}
          </div>

          {/* Full Description & Included Items */}
          <p className="mt-3 text-sm leading-[1.6] font-normal text-[#4A5B52]">
            {product.fullDescription}
          </p>

          {/* Step 1: Rose Colors */}
          {product.colors && product.colors.length > 0 && (
            <div className="mt-4">
              <div className="flex items-baseline justify-between">
                <label className="text-sm font-medium text-[#22332B]">
                  1. Cor das rosas
                </label>
                <span className="text-xs font-medium text-[#2E5545]">{selectedColor}</span>
              </div>

              <div className="pdp-colors-grid mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {product.colors.map((color) => {
                  const active = selectedColor === color.label;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => setSelectedColor(color.label)}
                      className={`cursor-pointer flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                        active
                          ? 'border-[#2E5545] bg-[#2E5545] text-white'
                          : 'border-[#344C42]/20 bg-white text-[#22332B] hover:border-[#2E5545]/50'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                        style={{ background: color.swatchStyle }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-medium">{color.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Stem Tier Selector */}
          {product.stemTiers && product.stemTiers.length > 0 && (
            <div className="mt-4">
              <div className="flex items-baseline justify-between">
                <label className="text-sm font-medium text-[#22332B]">
                  {product.colors ? '2.' : '1.'} Quantidade de rosas
                </label>
                <span className="text-xs tabular-nums font-medium text-[#2E5545]">
                  {selectedTier?.label} · {formatBRL(selectedTier?.price ?? product.basePrice)}
                </span>
              </div>

              <div className="pdp-stems-grid mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {product.stemTiers.map((tier) => {
                  const active = selectedTier?.count === tier.count;
                  return (
                    <button
                      key={tier.count}
                      type="button"
                      onClick={() => setSelectedStemCount(tier.count)}
                      className={`cursor-pointer min-h-[46px] rounded-xl border px-2.5 py-1.5 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                        active
                          ? 'border-[#2E5545] bg-[#2E5545] text-white'
                          : 'border-[#344C42]/20 bg-white text-[#22332B] hover:border-[#2E5545]/50'
                      }`}
                    >
                      <span className="block text-xs font-semibold">{tier.label}</span>
                      <span
                        className={`mt-0.5 block tabular-nums text-[11px] ${
                          active ? 'text-[#DFC5A0] font-medium' : 'text-[#5A6B62]'
                        }`}
                      >
                        {formatBRL(tier.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Custom Gift Card Message + Live Preview */}
          <div className="mt-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="card-message" className="text-sm font-medium text-[#22332B]">
                Mensagem do cartão (cortesia)
              </label>
              <span className="tabular-nums text-xs text-[#5A6B62]">
                {cardMessage.length}/140
              </span>
            </div>
            <textarea
              id="card-message"
              rows={2}
              maxLength={140}
              value={cardMessage}
              onChange={(e) => setCardMessage(e.target.value)}
              placeholder="Ex.: Feliz aniversário! Que o seu dia seja tão especial quanto você."
              className="mt-1.5 w-full resize-none rounded-xl border border-[#344C42]/22 bg-white px-3.5 py-2 text-sm text-[#22332B] placeholder:text-[#7D8A82] focus:border-[#2E5545] focus:outline-none"
            />
            {cardMessage.trim().length > 0 && (
              <div className="mt-2 rounded-xl border border-[#DFC5A0] bg-white px-3.5 py-2.5">
                <span className="text-[11px] font-medium text-[#8A6838]">
                  Prévia do cartão:
                </span>
                <p className="font-display mt-0.5 text-sm italic text-[#22332B]">
                  “{cardMessage.trim()}”
                </p>
              </div>
            )}
          </div>

          {/* Step 4: Complementary Chocolates */}
          {showChocolateUpsell && (
            <div className="mt-4 border-t border-[#344C42]/12 pt-3.5">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-medium text-[#22332B]">
                  Que tal adicionar um chocolate?
                </p>
                <span className="text-xs text-[#5A6B62]">Opcional</span>
              </div>

              <div className="mt-2 space-y-2">
                {chocolateAddons.map((addon) => {
                  const selected = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`cursor-pointer flex min-h-[50px] w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                        selected
                          ? 'border-[#2E5545] bg-[#2E5545] text-white'
                          : 'border-[#344C42]/18 bg-white text-[#22332B] hover:border-[#2E5545]/45'
                      }`}
                    >
                      <CatalogImage
                        src={addon.image}
                        original={addon.originalImage}
                        loading="lazy"
                        decoding="async"
                        alt={addon.name}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-xs font-medium sm:text-sm ${
                            selected ? 'text-white' : 'text-[#22332B]'
                          }`}
                        >
                          {addon.name}
                        </p>
                        <p
                          className={`truncate text-[11px] ${
                            selected ? 'text-white/80' : 'text-[#4A5B52]'
                          }`}
                        >
                          {addon.subtitle}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className={`tabular-nums text-xs font-semibold ${
                            selected ? 'text-[#DFC5A0]' : 'text-[#2E5545]'
                          }`}
                        >
                          +{formatBRL(addon.price)}
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-[#DFC5A0] bg-[#DFC5A0] text-[#22332B]'
                              : 'border-[#344C42]/30 bg-[#FAF8F5]'
                          }`}
                          aria-hidden="true"
                        >
                          {selected && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Action Buttons (Desktop >= 1024px: inline below options, no fixed bottom bar) */}
          <div className="pdp-desktop-actions mt-5 border-t border-[#344C42]/12 pt-4">
            <div className="flex h-11 items-center rounded-xl border border-[#344C42]/22 bg-white px-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Diminuir quantidade"
                className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-lg text-[#22332B] transition-colors hover:bg-[#FAF8F5]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="tabular-nums w-8 text-center text-sm font-semibold text-[#22332B]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                aria-label="Aumentar quantidade"
                className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-lg text-[#22332B] transition-colors hover:bg-[#FAF8F5]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={unitPriceWithAddons === null}
              className="cursor-pointer flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2E5545] px-6 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#234336] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Adicionar à sacola</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatBRL(totalPrice)}</span>
            </button>

            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#2E5545] bg-white px-5 text-sm font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] whitespace-nowrap"
            >
              Continuar comprando
            </button>
          </div>

          {/* Mobile Secondary Action (< 1024px) above sticky bottom bar */}
          <div className="pdp-mobile-continue mt-4">
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#2E5545] bg-white px-5 text-sm font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
            >
              Continuar comprando
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Buy Bar (< 1024px only) */}
      <div className="pdp-mobile-bar fixed inset-x-0 bottom-0 z-30 border-t border-[#344C42]/15 bg-white/95 px-4 py-2.5 backdrop-blur-sm">
        <div className="mx-auto flex max-w-xl items-center gap-2.5">
          <div className="flex h-11 items-center rounded-xl border border-[#344C42]/22 bg-[#FAF8F5] px-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Diminuir quantidade"
              className="cursor-pointer flex h-9 w-8 items-center justify-center rounded-lg text-[#22332B]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="tabular-nums w-6 text-center text-sm font-semibold text-[#22332B]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(99, q + 1))}
              aria-label="Aumentar quantidade"
              className="cursor-pointer flex h-9 w-8 items-center justify-center rounded-lg text-[#22332B]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
              disabled={unitPriceWithAddons === null}
            className="cursor-pointer flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2E5545] px-3 text-xs font-medium text-white transition-colors hover:bg-[#234336] sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Adicionar à sacola</span>
            <span className="tabular-nums shrink-0">{formatBRL(totalPrice)}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
