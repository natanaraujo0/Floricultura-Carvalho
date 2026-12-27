import { useStoreProfile, useCategoryLabel } from '../data/storeProfile';
import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Heart, MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
import { CategoryId } from '../types';

interface HeaderProps {
  cartCount: number;
  favoritesCount: number;
  activeCategory: CategoryId;
  availableCategories: CategoryId[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenFavorites: () => void;
  onOpenCart: () => void;
  onNavigateSection: (sectionId: string, filterCategory?: CategoryId) => void;
}

const PRIMARY_NAV_CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'todos', label: 'Produtos' },
  { id: 'mais-vendidos', label: 'Mais vendidos' },
  { id: 'baloes', label: 'Balões' },
  { id: 'botoes', label: 'Botões de flores' },
  { id: 'buques', label: 'Buquês' },
  { id: 'buques-especiais', label: 'Buquês especiais' },
  { id: 'cestas', label: 'Cestas' },
  { id: 'cestas-cafe', label: 'Cestas de café da manhã' },
  { id: 'chocolates', label: 'Chocolates' },
  { id: 'pelucias', label: 'Pelúcias' },
];

const MORE_NAV_LINKS: { label: string; sectionId: string; category?: CategoryId }[] = [
  { label: 'Sobre a loja', sectionId: 'como-pedir' },
  { label: 'Endereço e horários', sectionId: 'rodape' },
  { label: 'Ver toda a coleção', sectionId: 'catalogo', category: 'todos' },
];

export const Header: React.FC<HeaderProps> = ({
  cartCount,
  favoritesCount,
  activeCategory,
  availableCategories,
  searchQuery,
  onSearchChange,
  onOpenFavorites,
  onOpenCart,
  onNavigateSection,
}) => {
  const store = useStoreProfile();
  const categoryLabel = useCategoryLabel();
  const [moreOpen, setMoreOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const whatsappContactUrl = `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(
    `Olá, ${store.name}! Gostaria de falar com a loja.`
  )}`;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMoreOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigateSection('catalogo');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFC5A0]/25 bg-[#344C42] shadow-xs">
      {/* Row 1: Original Logo + Search Bar + Bag & Contact */}
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-1.5 sm:gap-4 sm:px-6 sm:py-2.5 lg:px-8">
        {/* Original Brand Logo Mark & Serif Signature */}
        <button
          type="button"
          onClick={() => onNavigateSection('topo', 'todos')}
          aria-label="Floricultura Carvalho — Voltar ao início"
          className="cursor-pointer flex shrink-0 items-center gap-2.5 rounded-lg text-left transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0]"
        >
          <img
            src="/assets/products/logo_rosa.png"
            alt=""
            aria-hidden="true"
            className="h-9 w-auto shrink-0 object-contain sm:h-11"
          />

          <span className="flex flex-col items-start leading-none whitespace-nowrap">
            <span className="font-brand text-[12px] font-medium tracking-[0.16em] text-[#DFC5A0] uppercase sm:text-[14px]">
              Floricultura
            </span>

            <span className="mt-0.5 flex items-center">
              <span className="font-brand text-[18px] font-medium tracking-[0.06em] text-[#F4DAC2] uppercase sm:text-[21px]">
                Carvalho
              </span>
              <img
                src="/assets/products/logo_coracao.png"
                alt=""
                aria-hidden="true"
                className="ml-0.5 h-3 w-auto shrink-0 object-contain sm:h-3.5"
              />
            </span>

            <span className="font-brand mt-0.5 hidden text-[10px] italic tracking-[0.02em] text-[#DFC5A0] sm:inline sm:text-[11px]">
              Flores que encantam, gestos que marcam.
            </span>
          </span>
        </button>

        {/* Center Wide Search Bar (sm and up) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden sm:flex flex-1 max-w-lg items-center overflow-hidden rounded-xl border border-white/15 bg-white"
        >
          <Search
            className="ml-3.5 h-4 w-4 shrink-0 text-[#5A6B62]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              onNavigateSection('catalogo');
            }}
            placeholder="O que você procura?"
            aria-label="Buscar produtos"
            className="h-10 w-full bg-transparent px-3 text-sm text-[#22332B] placeholder:text-[#6B7B73] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpar busca"
              className="cursor-pointer px-2 text-[#5A6B62] hover:text-[#22332B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Pesquisar"
            className="cursor-pointer flex h-10 w-11 shrink-0 items-center justify-center bg-[#DFC5A0] text-[#22332B] transition-colors hover:bg-[#D5B68C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2E5545]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        {/* Right Actions: Favorites, Bag & Contact */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenFavorites}
            aria-label={`Abrir Meus favoritos (${favoritesCount} ${
              favoritesCount === 1 ? 'produto' : 'produtos'
            })`}
            title="Meus favoritos"
            className="cursor-pointer relative flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFC5A0]/40 bg-[#2B4037] px-2.5 text-sm font-medium text-[#FAF8F5] transition-colors duration-150 hover:border-[#DFC5A0] hover:bg-[#2E5545] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:min-h-[44px] sm:gap-2 sm:px-3"
          >
            <Heart
              className={`h-4 w-4 text-[#DFC5A0] ${
                favoritesCount > 0 ? 'fill-[#DFC5A0]/25' : ''
              }`}
              aria-hidden="true"
            />
            <span className="hidden lg:inline whitespace-nowrap">Meus favoritos</span>
            <span className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DFC5A0] px-1.5 text-[11px] font-semibold text-[#22332B]">
              {favoritesCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Abrir sacola (${cartCount} itens)`}
            className="cursor-pointer relative flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFC5A0]/40 bg-[#2B4037] px-2.5 text-sm font-medium text-[#FAF8F5] transition-colors duration-150 hover:border-[#DFC5A0] hover:bg-[#2E5545] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:min-h-[44px] sm:gap-2 sm:px-3.5"
          >
            <ShoppingBag className="h-4 w-4 text-[#DFC5A0]" aria-hidden="true" />
            <span className="hidden md:inline">Sacola</span>
            <span className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DFC5A0] px-1.5 text-[11px] font-semibold text-[#22332B]">
              {cartCount}
            </span>
          </button>

          <a
            href={whatsappContactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-[#DFC5A0] transition-colors hover:bg-[#2B4037] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 text-[#DFC5A0]" aria-hidden="true" />
            <span>Fale conosco</span>
          </a>
        </div>
      </div>

      {/* Mobile Compact Search Row (<640px) */}
      <div className="border-t border-[#DFC5A0]/15 px-4 py-1.5 sm:hidden">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center overflow-hidden rounded-xl bg-white"
        >
          <Search
            className="ml-3 h-4 w-4 shrink-0 text-[#5A6B62]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              onNavigateSection('catalogo');
            }}
            placeholder="Buscar buquês, botões, cestas..."
            aria-label="Buscar produtos"
            className="h-9 w-full bg-transparent px-2.5 text-sm text-[#22332B] placeholder:text-[#6B7B73] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpar busca"
              className="cursor-pointer px-2 text-[#5A6B62]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>
      </div>

      {/* Row 2: Category Navigation Strip */}
      <div className="border-t border-[#DFC5A0]/20 bg-[#2C4138]">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-1.5 text-[13px] font-medium sm:justify-center sm:gap-5 sm:px-6 sm:py-2 lg:gap-7 lg:px-8">
          <nav
            aria-label={`Categorias de ${store.name}`}
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-4 overflow-x-auto sm:flex-initial sm:gap-5 lg:gap-7"
          >
            {PRIMARY_NAV_CATEGORIES.filter(item => !['baloes', 'cestas-cafe'].includes(item.id) || availableCategories.includes(item.id)).map((item) => {
              const isActive = activeCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onNavigateSection('catalogo', item.id);
                  }}
                  className={`cursor-pointer border-b-2 py-0.5 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:py-1 ${
                    isActive
                      ? 'border-[#DFC5A0] font-semibold text-[#DFC5A0] sm:font-medium sm:text-white'
                      : 'border-transparent text-[#DFC5A0] hover:text-white'
                  }`}
                >
                  {categoryLabel(item.label)}
                </button>
              );
            })}
          </nav>

          {/* Ver mais Dropdown */}
          <div ref={dropdownRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              onClick={() => setMoreOpen((prev) => !prev)}
              className={`cursor-pointer inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:rounded-none sm:border-0 sm:border-b-2 sm:bg-transparent sm:px-0 sm:py-1 sm:text-[13px] ${
                moreOpen
                  ? 'border-[#DFC5A0] bg-[#2B4037] text-[#DFC5A0] sm:bg-transparent sm:text-white'
                  : 'border-[#DFC5A0]/55 bg-[#2B4037]/80 text-[#DFC5A0] hover:border-[#DFC5A0] hover:text-white sm:border-transparent sm:bg-transparent'
              }`}
            >
              <span>Ver mais</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  moreOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-[#DFC5A0]/30 bg-[#344C42] py-1.5 shadow-lg"
              >
                {MORE_NAV_LINKS.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreOpen(false);
                      onNavigateSection(link.sectionId, link.category);
                    }}
                    className="cursor-pointer flex w-full items-center justify-between px-4 py-2 text-left text-xs font-medium text-[#DFC5A0] transition-colors hover:bg-[#2C4138] hover:text-white"
                  >
                    <span>{link.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
