import { staticProductPhoto } from '../data/staticProductPhoto';
import { useStoreProfile } from '../data/storeProfile';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CatalogImage } from './CatalogImage';
import { Check, Copy, Minus, Plus, Trash2, X } from 'lucide-react';
import { CartItem, DeliveryMethod } from '../types';
import { formatCents, lineCents, totalCents, wellFormed } from '../data/catalogCart';
import { StudioIllustration } from './BotanicalVisuals';

interface CartDrawerProps {
  isOpen: boolean;
  catalogMessage: string;
  cartReady: boolean;
  onVerifyCart: () => void;
  isCartFresh: () => boolean;
  items: CartItem[];
  deliveryMethod: DeliveryMethod;
  customerName: string;
  onCustomerNameChange: (name: string) => void;
  onDeliveryChange: (method: DeliveryMethod) => void;
  onClose: () => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  colorsForItem: (id: string) => string[];
  onChooseColor: (cartKey: string, color: string) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  catalogMessage,
  cartReady,
  onVerifyCart,
  isCartFresh,
  items,
  deliveryMethod,
  customerName,
  onCustomerNameChange,
  onDeliveryChange,
  onClose,
  onUpdateQuantity,
  colorsForItem,
  onChooseColor,
  onRemoveItem,
  onClearCart,
}) => {
  const store = useStoreProfile();
  const [copied, setCopied] = useState(false);
  const [highlightDelivery, setHighlightDelivery] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const deliverySectionRef = useRef<HTMLDivElement>(null);
  const scrollRafRef = useRef<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  const subtotal = useMemo(
    () => totalCents(items),
    [items]
  );

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const whatsappMessage = useMemo(() => {
    const lines: string[] = [
      `Olá, *${store.name}*! Gostaria de fazer um pedido:`,
      '',
    ];

    const name = customerName.replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim();
    if (name) {
      lines.push(`*Cliente:* ${name}`);
      lines.push('');
    }

    items.forEach((item, index) => {
      lines.push(`${index + 1}. *${item.productName}* (x${item.quantity})`);
      if (item.selectedColor) {
        lines.push(`   • Cor das rosas: ${item.selectedColor}`);
      }
      if (item.selectedStems) {
        lines.push(`   • Quantidade de rosas: ${item.selectedStems}`);
      }
      if (item.addons.length > 0) {
        lines.push(
          `   • Adicionais: ${item.addons.map((a) => a.name).join(', ')}`
        );
      }
      if (item.cardMessage) {
        const card = item.cardMessage.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
          .replace(/\r\n?|\u2028|\u2029/g, '\n')
          .replace(/\n/g, '\n> ');
        lines.push(`   • Cartão: "${card}"`);
      }
      lines.push(`   • Preço unitário: ${formatCents(item.unitPriceCents)}`);
      lines.push(`   • Total do item: ${formatCents(lineCents(item))}`);
      const photo = staticProductPhoto(item.originalImage);
      if (photo) lines.push('   • Foto: ' + photo);
      for (const addon of item.addons) {
        const addonPhoto = staticProductPhoto(addon.originalImage);
        if (addonPhoto) lines.push(`   • Foto (${addon.name}): ${addonPhoto}`);
      }
      lines.push('');
    });

    lines.push(
      `*Recebimento:* ${
        deliveryMethod === 'pickup'
          ? `Retirar na loja (${store.address})`
          : 'Uber Flash solicitado e pago pelo cliente após confirmação da loja'
      }`
    );
    lines.push(`*Subtotal do pedido:* ${formatCents(subtotal)}`);
    lines.push('');
    lines.push('Aguardo confirmação de disponibilidade e pagamento!');

    return wellFormed(lines.join('\n'));
  }, [items, customerName, deliveryMethod, subtotal]);

  const whatsappUrl = `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  const colorPending = items.some(item => item.needsColor);

  const handleCopySummary = async () => {
    if (!deliveryMethod || !items.length || !cartReady || colorPending) return;
    if (!isCartFresh()) { onVerifyCart(); return; }
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleScrollToDelivery = () => {
    const container = bodyRef.current;
    const target = deliverySectionRef.current;
    if (!container || !target) return;

    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
    }

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const startTop = container.scrollTop;
    const rawTargetTop = startTop + (targetRect.top - containerRect.top) - 12;
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const endTop = Math.max(0, Math.min(rawTargetTop, maxScroll));
    const distance = endTop - startTop;
    const duration = 700;
    const startTime = performance.now();

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      container.scrollTop = startTop + distance * easeInOutCubic(progress);
      if (progress < 1) {
        scrollRafRef.current = requestAnimationFrame(step);
      } else {
        scrollRafRef.current = null;
      }
    };

    scrollRafRef.current = requestAnimationFrame(step);

    setHighlightDelivery(true);
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    highlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightDelivery(false);
    }, 1500);
  };

  if (!isOpen) return null;

  const canCheckout = cartReady && items.length > 0 && deliveryMethod !== null && !colorPending;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Sacola de compras"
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
            <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-white">
              Meu pedido
            </h2>
            <p className="mt-0.5 text-xs text-[#DFC5A0] tabular-nums">
              {totalCount} {totalCount === 1 ? 'item na sacola' : 'itens na sacola'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="cursor-pointer flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFC5A0]/40 bg-[#2B4037] text-[#DFC5A0] transition-colors hover:bg-[#2E5545] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div ref={bodyRef} className="flex-1 overflow-y-auto px-5 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <p className="font-display text-xl font-semibold text-[#22332B]">
                Sua sacola está vazia
              </p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#4A5B52]">
                Escolha um buquê, botão de rosa, cesta ou chocolate para montar o seu presente.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer mt-6 min-h-[44px] rounded-xl border border-[#2E5545] bg-white px-6 py-2.5 text-sm font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545]"
              >
                Ver coleção
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Itemized List */}
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.cartKey}
                    className="flex gap-3.5 rounded-xl border border-[#344C42]/14 bg-white p-3.5"
                  >
                    <div className="h-18 w-18 shrink-0 overflow-hidden rounded-lg border border-[#344C42]/10 bg-[#FAF8F5]">
                      {item.image ? (
                        <CatalogImage
                          src={item.image}
                          original={item.originalImage}
                          loading="lazy"
                          decoding="async"
                          alt={item.productName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : item.illustrationVariant ? (
                        <StudioIllustration variant={item.illustrationVariant} />
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-[15px] font-semibold leading-snug text-[#22332B]">
                          {item.productName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartKey)}
                          aria-label={`Remover ${item.productName}`}
                          className="cursor-pointer shrink-0 rounded-lg p-1.5 text-[#5A6B62] transition-colors hover:bg-[#FDF0F2] hover:text-[#9E2430]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {item.needsColor && (
                        <label className="mt-2 block text-xs font-semibold text-[#22332B]">
                          Escolha a cor das rosas
                          <select
                            className="mt-1 block w-full rounded-lg border border-[#344C42]/25 bg-white px-2 py-2"
                            aria-label={`Cor das rosas para ${item.productName}`}
                            value=""
                            onChange={event => onChooseColor(item.cartKey, event.target.value)}
                          >
                            <option value="" disabled>Selecione uma cor</option>
                            {colorsForItem(item.productId).map(color => <option key={color} value={color}>{color}</option>)}
                          </select>
                        </label>
                      )}

                      {(item.selectedColor || item.selectedStems) && (
                        <p className="mt-0.5 text-xs font-medium text-[#4A5B52]">
                          {[item.selectedColor && 'Cor das rosas: ' + item.selectedColor, item.selectedStems].filter(Boolean).join(' · ')}
                        </p>
                      )}

                      {item.addons.length > 0 && (
                        <p className="mt-1 text-xs text-[#4A5B52]">
                          + {item.addons.map((a) => a.name).join(', ')}
                        </p>
                      )}

                      {item.cardMessage && (
                        <p className="mt-1.5 line-clamp-2 rounded-lg bg-[#FAF8F5] px-2.5 py-1.5 text-xs italic text-[#4A5B52]">
                          Cartão: “{item.cardMessage}”
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex h-9 items-center rounded-xl border border-[#344C42]/18 bg-[#FAF8F5] px-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartKey, -1)}
                            aria-label="Diminuir quantidade"
                            className="cursor-pointer flex h-7 w-7 items-center justify-center rounded-lg text-[#22332B] hover:bg-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="tabular-nums w-7 text-center text-xs font-semibold text-[#22332B]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartKey, 1)}
                            aria-label="Aumentar quantidade"
                            className="cursor-pointer flex h-7 w-7 items-center justify-center rounded-lg text-[#22332B] hover:bg-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="tabular-nums text-sm font-semibold text-[#22332B]">
                          {formatCents(lineCents(item))}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Delivery Choice */}
              <div
                ref={deliverySectionRef}
                className={`border-t border-[#344C42]/14 pt-4 rounded-xl transition-all duration-300 ${
                  highlightDelivery ? 'ring-2 ring-[#DFC5A0] bg-white p-2.5 -mx-2.5' : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#22332B]">
                    Como deseja receber seu pedido?
                  </p>
                  {deliveryMethod === null && (
                    <span className="text-[11px] font-medium text-[#9E2430]">
                      Obrigatório
                    </span>
                  )}
                </div>

                <div className="mt-2.5 space-y-2">
                  <button
                    type="button"
                    onClick={() => onDeliveryChange('pickup')}
                    className={`cursor-pointer flex min-h-[56px] w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                      deliveryMethod === 'pickup'
                        ? 'border-2 border-[#2E5545] bg-white'
                        : 'border-[#344C42]/18 bg-white hover:border-[#2E5545]/50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                        deliveryMethod === 'pickup'
                          ? 'border-[#2E5545] bg-[#2E5545]'
                          : 'border-[#5A6B62] bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {deliveryMethod === 'pickup' && (
                        <span className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#22332B]">
                        Retirar na loja
                      </p>
                      <p className="mt-0.5 text-xs text-[#4A5B52]">
                        {store.address}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeliveryChange('uber-flash')}
                    className={`cursor-pointer flex min-h-[56px] w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                      deliveryMethod === 'uber-flash'
                        ? 'border-2 border-[#2E5545] bg-white'
                        : 'border-[#344C42]/18 bg-white hover:border-[#2E5545]/50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                        deliveryMethod === 'uber-flash'
                          ? 'border-[#2E5545] bg-[#2E5545]'
                          : 'border-[#5A6B62] bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {deliveryMethod === 'uber-flash' && (
                        <span className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#22332B]">
                        Entrega por Uber Flash
                      </p>
                      <p className="mt-0.5 text-xs text-[#4A5B52]">
                        Solicitado e pago pelo cliente após confirmação da loja
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Optional Name */}
              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-xs font-medium text-[#22332B]"
                >
                  Seu nome (opcional)
                </label>
                <input
                  id="customer-name"
                  type="text"
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => onCustomerNameChange(e.target.value)}
                  placeholder="Como podemos lhe chamar no WhatsApp?"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#344C42]/20 bg-white px-3.5 text-sm text-[#22332B] placeholder:text-[#7D8A82] focus:border-[#2E5545] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {catalogMessage && <p role="status" className="border-t border-[#DFC5A0]/25 px-5 py-2 text-sm text-[#4A5B52]">{catalogMessage}{!cartReady && <button type="button" className="ml-2 underline" onClick={onVerifyCart}>Tentar novamente</button>}</p>}

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#DFC5A0]/25 bg-[#344C42] px-5 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#DFC5A0]">Subtotal estimado</span>
              <span className="tabular-nums text-xl font-semibold text-white">
                {formatCents(subtotal)}
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {canCheckout ? (
                <a
                  href={whatsappUrl}
                  onClick={(event) => { if (!isCartFresh()) { event.preventDefault(); onVerifyCart(); } }}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#16803D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#126831] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <svg
                    className="h-4.5 w-4.5 shrink-0 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.5 7.5 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.3-.4v-.4c0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3Z" />
                  </svg>
                  <span>Finalizar pedido pelo WhatsApp</span>
                </a>
              ) : colorPending ? (
                <p role="status" className="rounded-xl border border-[#DFC5A0]/50 px-4 py-3 text-center text-xs text-[#DFC5A0]">
                  Escolha a cor das rosas dos itens pendentes para finalizar o pedido.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleScrollToDelivery}
                  className="cursor-pointer flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#DFC5A0]/50 bg-[#2B4037] px-4 text-xs font-medium text-[#DFC5A0] transition-colors hover:bg-[#2E5545] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0]"
                >
                  Escolha retirar na loja ou Uber Flash acima
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canCheckout}
                  onClick={handleCopySummary}
                  className={`flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-xs font-medium transition-colors ${
                    canCheckout
                      ? 'cursor-pointer border-[#DFC5A0]/40 bg-[#2B4037] text-[#DFC5A0] hover:border-[#DFC5A0] hover:text-white'
                      : 'cursor-not-allowed border-white/15 bg-[#2B4037]/50 text-white/50'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#DFC5A0]" />
                      <span>Resumo copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar resumo do pedido</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClearCart}
                  className="cursor-pointer min-h-[40px] rounded-xl px-3.5 text-xs font-medium text-[#DFC5A0] transition-colors hover:bg-[#2B4037] hover:text-white"
                >
                  Limpar
                </button>
              </div>
            </div>

            <p className="mt-2.5 text-center text-[11px] text-[#DFC5A0]/90">
              A disponibilidade, o pagamento e a entrega serão confirmados pelo WhatsApp.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
