import { useStoreProfile } from './data/storeProfile';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { CartItem, CategoryId, ChocolateAddon, DeliveryMethod, Product } from './types';
import { formatBRL, isProductId } from './data/catalog';
import { catalogRepository } from './data/catalogRepository';
import { useCatalog } from './data/useCatalog';
import { CatalogImage } from './components/CatalogImage';
import { readSavedCart, saveCart, reconcileCart, cartIds, mergeCart, selectionKey, lineCents, totalCents, formatCents, validTotal, type CartSelection } from './data/catalogCart';
import { POLICY_LINKS, type PolicyDocType } from './data/policies';
import { productFromUrl, productHref, productQualifier, requestedProductFromUrl } from './data/productRoutes';
import { canonicalProductId } from './data/catalogFeatures';
import { HOME_TITLE, HOME_DESCRIPTION, SITE_ORIGIN, productTitle, productDescription } from './data/seoMetadata';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HomeShowcase } from './components/HomeShowcase';
import { ProductGrid } from './components/ProductGrid';
import { AtelierInfo } from './components/AtelierInfo';
import {
  CookieConsent,
  type CookiePreferences,
} from './components/CookieConsent';

const ProductStudio = lazy(() => import('./components/ProductStudio').then(module => ({ default: module.ProductStudio })));
const CartDrawer = lazy(() => import('./components/CartDrawer').then(module => ({ default: module.CartDrawer })));
const FavoritesDrawer = lazy(() => import('./components/FavoritesDrawer').then(module => ({ default: module.FavoritesDrawer })));

const STORAGE_KEY_FAVORITES = 'floricultura_carvalho_favorites_v1';
const STORAGE_KEY_COOKIE_PREFS = 'floricultura_carvalho_cookie_prefs_v1';

export default function App() {
  const store = useStoreProfile();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [deepLink, setDeepLink] = useState(() => productFromUrl(new URL(window.location.href)));
  const [detailUnavailable, setDetailUnavailable] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryId>('todos');
  const [promoOnly, setPromoOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState<boolean>(false);
  const [cookiePreferences, setCookiePreferences] = useState<CookiePreferences | null>(
    () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_COOKIE_PREFS);
        if (!saved) return null;
        const parsed = JSON.parse(saved) as Partial<CookiePreferences>;
        if (typeof parsed.experience !== 'boolean' || typeof parsed.analytics !== 'boolean') {
          return null;
        }
        return {
          essential: true,
          experience: parsed.experience,
          analytics: parsed.analytics,
          updatedAt:
            typeof parsed.updatedAt === 'string'
              ? parsed.updatedAt
              : new Date().toISOString(),
        };
      } catch {
        return null;
      }
    }
  );
  const [isCookiePreferencesOpen, setIsCookiePreferencesOpen] = useState<boolean>(false);
  const [activePolicyDoc, setActivePolicyDoc] = useState<PolicyDocType | null>(() =>
    POLICY_LINKS.find(policy => policy.hash === window.location.hash)?.id ?? null
  );
  const [addedModalItem, setAddedModalItem] = useState<CartItem | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FAVORITES);
      if (!saved) return [];
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return [...new Set(parsed.filter(isProductId).map(canonicalProductId))];
    } catch {
      return [];
    }
  });

  const [savedCart] = useState(() => readSavedCart());
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(!savedCart.current.length && !savedCart.legacy.length);
  const [cartMessage, setCartMessage] = useState('');
  const [cartRetry, setCartRetry] = useState(0);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(null);
  const [customerName, setCustomerName] = useState('');
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
  useEffect(() => {
    if (deepLink) return;
    const canonical = SITE_ORIGIN + (selectedProduct ? productHref(selectedProduct.id) : '/');
    const qualifier = selectedProduct ? productQualifier(selectedProduct.id) : undefined;
    const title = selectedProduct ? productTitle(selectedProduct.name, qualifier) : HOME_TITLE;
    const description = selectedProduct
      ? productDescription(selectedProduct.name, selectedProduct.fullDescription, qualifier)
      : HOME_DESCRIPTION;
    document.title = title;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical);
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical);
    document.querySelector('meta[property="og:type"]')?.setAttribute('content', selectedProduct ? 'product' : 'website');
    const image = selectedProduct?.image ?? '/assets/products/logo_rosa.png';
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', new URL(image, SITE_ORIGIN).href);
  }, [deepLink, selectedProduct]);

  const catalogVisible = !selectedProduct && !deepLink;
  const catalog = useCatalog(catalogVisible, activeCategory, searchQuery, promoOnly,
    Boolean(addedModalItem));
  const allChocolateAddons = catalog.chocolates;
  const chocolateStrip = useRef<HTMLDivElement>(null);

  const scrollChocolates = (direction: -1 | 1) => {
    const strip = chocolateStrip.current;
    const first = strip?.firstElementChild;
    if (!strip || !first) return;

    const end = strip.scrollWidth - strip.clientWidth;
    const start = first.getBoundingClientRect().left;
    const stops = Array.from(strip.children, card =>
      Math.min(Math.round(card.getBoundingClientRect().left - start), end)
    );
    const current = strip.scrollLeft;
    const target = direction === 1
      ? stops.find(stop => stop > current + 1)
      : stops.reverse().find(stop => stop < current - 1);

    if (target !== undefined) strip.scrollTo({ left: target, behavior: 'instant' });
  };

  useEffect(() => {
    function syncPolicyHash() {
      const policy = POLICY_LINKS.find(link => link.hash === window.location.hash);
      if (policy) setActivePolicyDoc(policy.id);
      return Boolean(policy);
    }

    function syncRoute() {
      if (syncPolicyHash()) return;
      setActivePolicyDoc(null);
      const id = productFromUrl(new URL(window.location.href));
      setSelectedProduct(null);
      setDetailUnavailable(false);
      setDeepLink(id);
      if (!id && window.location.hash === '#carrinho') setIsCartOpen(true);
      if (!id && ['#catalog', '#produtos', '#catalogo'].includes(window.location.hash)) {
        requestAnimationFrame(() => document.getElementById('catalogo')?.scrollIntoView());
      }
    }
    if (window.location.hash) syncRoute();
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncPolicyHash);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncPolicyHash);
    };
  }, []);

  useEffect(() => {
    if (!deepLink) return;
    let active = true;
    catalogRepository.loadByIds([deepLink]).then(([product]) => {
      if (!active) return;
      if (product) {
        const url = new URL(window.location.href);
        const requested = requestedProductFromUrl(url);
        if (requested && requested !== product.id) window.history.replaceState(window.history.state, '', productHref(product.id));
        setSelectedProduct(product);
        setDeepLink(null);
      }
      else setDetailUnavailable(true);
    }).catch(() => { if (active) setDetailUnavailable(true); });
    return () => { active = false; };
  }, [deepLink]);

  const [unavailableFavorites, setUnavailableFavorites] = useState<string[]>([]);

  useEffect(() => {
    if (!isFavoritesOpen) return;
    let active = true;
    setUnavailableFavorites([]);
    setFavoriteProducts(favoriteIds.flatMap(id => catalogRepository.getById(id) ?? []));
    catalogRepository.loadByIds(favoriteIds).then(products => {
      if (!active) return;
      setFavoriteProducts(products);
      const found = new Set(products.map(product => product.id));
      setUnavailableFavorites(favoriteIds.filter(id => !found.has(id)));
    }).catch(() => {});
    return () => { active = false; };
  }, [favoriteIds, isFavoritesOpen]);

  useEffect(() => {
    if (cartReady || (catalogVisible && !catalog.homeReady)) return;
    let active = true;
    catalogRepository.loadByIds(cartIds([...savedCart.current, ...savedCart.legacy]), true).then(() => {
      if (!active) return;
      const hasMissingMigration = [...savedCart.current, ...savedCart.legacy].some(item => {
        const id = canonicalProductId(item.productId);
        return (id !== item.productId || item.needsColor) && !catalogRepository.getById(id);
      });
      if (hasMissingMigration) throw new Error('Produto migrado indisponível na consulta do catálogo.');
      const current = reconcileCart(savedCart.current, catalogRepository.getById);
      const legacy = reconcileCart(savedCart.legacy, catalogRepository.getById);
      const merged = mergeCart(current, legacy, true);
      setCartItems(validTotal(merged) ? merged : current.length ? current : legacy);
      setCartMessage('A sacola foi conferida. Os valores e itens disponíveis seguem o catálogo atual.');
      setCartReady(true);
    }).catch(() => {
      if (active) setCartMessage('Não foi possível conferir a sacola. Seus itens continuam salvos.');
    });
    return () => { active = false; };
  }, [cartReady, catalogVisible, catalog.homeReady, savedCart, cartRetry]);

  useEffect(() => {
    if (!cartReady) return;
    try { saveCart(cartItems); }
    catch { setCartMessage('Este navegador não conseguiu salvar a sacola para a próxima visita.'); }
  }, [cartItems, cartReady]);

  const chooseCategory = (category: CategoryId) => {
    catalog.resetView();
    setActiveCategory(category);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  const saveCookiePreferences = () => {
    const payload: CookiePreferences = {
      essential: true,
      experience: false,
      analytics: false,
      updatedAt: new Date().toISOString(),
    };
    setCookiePreferences(payload);
    setIsCookiePreferencesOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY_COOKIE_PREFS, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  };

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartTotal = totalCents(cartItems);

  const liveAddedItem = useMemo(
    () =>
      addedModalItem
        ? cartItems.find((item) => item.cartKey === addedModalItem.cartKey) ?? null
        : null,
    [addedModalItem, cartItems]
  );

  const updateProductUrlParam = (productId: string | null) => {
    try {
      const url = new URL(window.location.href);
      if (productId) {
        const href = productHref(productId);
        if (url.pathname + url.search === href) return;
        const fromCatalog = !productFromUrl(url);
        if (fromCatalog) window.history.pushState({ fromCatalog: true }, '', href);
        else window.history.replaceState(window.history.state, '', href);
      } else {
        url.pathname = '/';
        url.searchParams.delete('produto');
        window.history.replaceState(null, '', url);
      }
    } catch {
      // Ignore history API errors
    }
  };

  const handleToggleFavorite = (productId: string) => {
    if (!isProductId(productId)) return;
    setFavoriteIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectProduct = (product: Product) => {
    setDeepLink(null);
    setSelectedProduct(product);
    updateProductUrlParam(product.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId: string, filterCategory?: CategoryId) => {
    if (filterCategory) {
      chooseCategory(filterCategory);
    }

    if (selectedProduct || deepLink) {
      setSelectedProduct(null);
      setDeepLink(null);
      updateProductUrlParam(null);
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
      return;
    }

    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (selection: CartSelection, showConfirmation = true) => {
    if (!cartReady) { setIsCartOpen(true); return; }
    const [item] = reconcileCart([selection], catalogRepository.getById);
    if (!item) {
      setCartMessage('Este item não está disponível para compra.');
      setIsCartOpen(true);
      return;
    }
    const next = mergeCart(cartItems, [item]);
    if (!validTotal(next)) return;
    setCartItems(next);
    if (showConfirmation) setAddedModalItem(item);
  };

  const handleUpdateQuantity = (cartKey: string, delta: number) => {
    setCartItems(items => {
      const next = items.map(item => item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item)
        .filter(item => item.quantity > 0);
      return validTotal(next) ? next : items;
    });
  };

  const handleRemoveItem = (cartKey: string) => {
    setCartItems(items => items.filter(item => item.cartKey !== cartKey));
  };

  const handleClearCart = () => {
    setCartItems([]);
    setAddedModalItem(null);
    setDeliveryMethod(null);
  };

  const chocolateSelection = (addon: ChocolateAddon): CartSelection => ({
    productId: addon.id, quantity: 1, addons: [],
  });
  const handleAddChocolate = (addon: ChocolateAddon) => handleAddToCart(chocolateSelection(addon), false);
  const handleDecreaseChocolate = (addon: ChocolateAddon) => handleUpdateQuantity(selectionKey(chocolateSelection(addon)), -1);

  const chooseCartColor = (key: string, color: string) => {
    setCartItems(items => {
      const item = items.find(line => line.cartKey === key && line.needsColor);
      if (!item || !catalogRepository.getById(item.productId)?.colors?.some(option => option.label === color)) return items;
      const [updated] = reconcileCart([{ ...item, selectedColor: color, needsColor: undefined }], catalogRepository.getById);
      if (!updated) return items;
      const next = mergeCart(items.filter(line => line.cartKey !== key), [updated]);
      return validTotal(next) ? next : items;
    });
  };

  const verifyCart = () => {
    if (!cartReady) { setCartRetry(value => value + 1); return; }
    setCartMessage('Conferindo preço e disponibilidade…');
    catalogRepository.loadByIds(cartIds(cartItems), true).then(() => {
      setCartItems(items => reconcileCart(items, catalogRepository.getById));
      setCartMessage('Confira a sacola atualizada antes de finalizar.');
    }).catch(() => setCartMessage('Não foi possível conferir preço e disponibilidade. Tente novamente.'));
  };

  const directWhatsappUrl = `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(
    `Olá, ${store.name}! Gostaria de tirar uma dúvida sobre flores e presentes.`
  )}`;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F5] text-[#22332B]">
      <Header
        cartCount={totalCartCount}
        favoritesCount={favoriteIds.length}
        availableCategories={catalog.availableCategories}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onSearchChange={(value) => {
          if (selectedProduct || deepLink) {
            setSelectedProduct(null);
            setDeepLink(null);
            updateProductUrlParam(null);
          }
          setSearchQuery(value);
        }}
        onOpenFavorites={() => setIsFavoritesOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigateSection={handleNavigateSection}
      />

      <main>
        {deepLink ? (
          <section className="mx-auto max-w-4xl px-6 py-12 text-center" role="status">
            <p>{detailUnavailable ? 'Produto indisponível ou catálogo temporariamente indisponível.' : 'Carregando produto…'}</p>
            <button type="button" className="mt-4 rounded-xl border border-[#2E5545] px-4 py-2" onClick={() => { setDeepLink(null); updateProductUrlParam(null); }}>
              Voltar ao catálogo
            </button>
          </section>
        ) : selectedProduct ? (
          <Suspense fallback={<p className="p-6 text-center" role="status">Carregando produto…</p>}>
          <ProductStudio
            key={selectedProduct.id}
            product={selectedProduct}
            isFavorite={favoriteIds.includes(selectedProduct.id)}
            onToggleFavorite={() => handleToggleFavorite(selectedProduct.id)}
            onBack={() => {
              if (window.history.state?.fromCatalog) {
                window.history.back();
                return;
              }
              setSelectedProduct(null);
              updateProductUrlParam(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateCategory={(category) => handleNavigateSection('catalogo', category)}
            onAddToCart={handleAddToCart}
          />
          </Suspense>
        ) : (
          <>
            <Hero
              onExploreCatalog={() => handleNavigateSection('catalogo', 'todos')}
              onSelectBestsellers={() => handleNavigateSection('catalogo', 'mais-vendidos')}
            />

            <HomeShowcase
              products={catalog.home}
              bestsellers={catalog.bestsellers}
              showBestsellers={catalog.grouped}
              activeCategory={activeCategory}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onSelectCategory={(category) => handleNavigateSection('catalogo', category)}
              onSelectProduct={handleSelectProduct}
            />

            <ProductGrid
              products={catalog.products}
              grouped={catalog.grouped}
              listAll={catalog.listAll}
              availableCategories={catalog.availableCategories}
              loading={catalog.loading}
              unavailable={catalog.unavailable}
              hasMore={catalog.hasMore}
              onLoadMore={catalog.loadMore}
              onRetry={catalog.retry}
              onListAll={catalog.showAll}
              activeCategory={activeCategory}
              promoOnly={promoOnly}
              searchQuery={searchQuery}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onCategoryChange={chooseCategory}
              onPromoChange={setPromoOnly}
              onClearSearch={() => setSearchQuery('')}
              onSelectProduct={handleSelectProduct}
            />
          </>
        )}

        <AtelierInfo
          onOpenPolicyDoc={(doc) => setActivePolicyDoc(doc)}
          onOpenCookiePreferences={() => setIsCookiePreferencesOpen(true)}
        />
      </main>

      <Suspense fallback={null}>
        {isCartOpen && <CartDrawer
          isOpen={isCartOpen}
          items={cartItems}
          catalogMessage={cartMessage}
          cartReady={cartReady}
          onVerifyCart={verifyCart}
          isCartFresh={() => catalogRepository.areFresh(cartIds(cartItems)) && JSON.stringify(reconcileCart(cartItems, catalogRepository.getById)) === JSON.stringify(cartItems)}
          deliveryMethod={deliveryMethod}
          customerName={customerName}
          onCustomerNameChange={setCustomerName}
          onDeliveryChange={setDeliveryMethod}
          onClose={() => setIsCartOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          colorsForItem={id => catalogRepository.getById(id)?.colors?.map(option => option.label) ?? []}
          onChooseColor={chooseCartColor}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
        />}

        {isFavoritesOpen && <FavoritesDrawer
          isOpen={isFavoritesOpen}
          products={favoriteProducts}
          unavailableIds={unavailableFavorites}
          onClose={() => setIsFavoritesOpen(false)}
          onSelectProduct={handleSelectProduct}
          onRemoveFavorite={handleToggleFavorite}
          onClearFavorites={() => setFavoriteIds([])}
          onExploreCatalog={() => handleNavigateSection('catalogo', 'todos')}
        />}
      </Suspense>

      {/* Centered "Produto adicionado à sacola!" Confirmation Modal */}
      {addedModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="added-bag-title"
        >
          <div
            onClick={() => setAddedModalItem(null)}
            className="fixed inset-0 bg-[#18241E]/60 backdrop-blur-[2px]"
          />

          <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#344C42]/18 bg-[#FAF8F5] px-5 py-6 text-center shadow-2xl sm:px-6">
            <button
              type="button"
              onClick={() => setAddedModalItem(null)}
              aria-label="Fechar janela"
              className="cursor-pointer absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-[#344C42]/18 bg-white text-[#22332B] transition-colors hover:bg-[#FAF8F5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <h2
              id="added-bag-title"
              className="font-display pr-6 text-lg font-semibold leading-snug text-[#22332B]"
            >
              Produto adicionado à sacola!
            </h2>

            {/* Added Product Summary with Quantity & Remove Action */}
            {liveAddedItem ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#344C42]/14 bg-white p-3 text-left">
                {liveAddedItem.image && (
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#344C42]/10 bg-[#FAF8F5]">
                    <CatalogImage
                      src={liveAddedItem.image}
                      original={liveAddedItem.originalImage}
                      loading="lazy"
                      decoding="async"
                      alt={liveAddedItem.productName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-medium text-[#22332B]">
                      {liveAddedItem.productName}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(liveAddedItem.cartKey)}
                      aria-label={`Remover ${liveAddedItem.productName}`}
                      className="cursor-pointer inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[#9E2430] transition-colors hover:bg-[#FDF0F2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remover</span>
                    </button>
                  </div>

                  {(liveAddedItem.selectedColor || liveAddedItem.selectedStems) && (
                    <p className="mt-0.5 truncate text-[11px] text-[#4A5B52]">
                      {[liveAddedItem.selectedColor, liveAddedItem.selectedStems]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex h-8 items-center rounded-xl border border-[#344C42]/18 bg-[#FAF8F5] px-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(liveAddedItem.cartKey, -1)}
                        aria-label="Diminuir quantidade do produto"
                        className="cursor-pointer flex h-6 w-6 items-center justify-center rounded-lg text-[#22332B] hover:bg-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="tabular-nums w-6 text-center text-xs font-semibold text-[#22332B]">
                        {liveAddedItem.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(liveAddedItem.cartKey, 1)}
                        aria-label="Aumentar quantidade do produto"
                        className="cursor-pointer flex h-6 w-6 items-center justify-center rounded-lg text-[#22332B] hover:bg-white"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <span className="tabular-nums text-sm font-semibold text-[#22332B]">
                      {formatCents(lineCents(liveAddedItem))}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 rounded-xl border border-[#344C42]/14 bg-white px-3 py-2 text-xs font-medium text-[#4A5B52]">
                Este item foi removido da sacola.
              </p>
            )}

            {/* Chocolate Upsell Inside Popup */}
            <div className="mt-4 rounded-xl border border-[#8A6838]/25 bg-white p-3.5 text-left">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p id="chocolate-suggestions-heading" className="font-display text-sm font-semibold text-[#8A6838]">
                    Que tal adoçar esse momento?
                  </p>
                  <p className="mt-0.5 text-xs text-[#4A5B52]">
                    {allChocolateAddons.length ? "Complete seu presente com um chocolate especial." : "Sem sugestões de chocolates no momento."}
                  </p>
                </div>
                {allChocolateAddons.length > 1 && (
                  <div className="flex shrink-0 gap-1">
                    <button type="button" aria-label="Ver chocolates anteriores" aria-controls="chocolate-suggestions" onClick={() => scrollChocolates(-1)} className="grid size-7 cursor-pointer place-items-center rounded-md border border-[#8A6838]/25 text-[#8A6838] hover:bg-[#FAF8F5]">
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </button>
                    <button type="button" aria-label="Ver próximos chocolates" aria-controls="chocolate-suggestions" onClick={() => scrollChocolates(1)} className="grid size-7 cursor-pointer place-items-center rounded-md border border-[#8A6838]/25 text-[#8A6838] hover:bg-[#FAF8F5]">
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <div
                id="chocolate-suggestions"
                ref={chocolateStrip}
                role="region"
                aria-labelledby="chocolate-suggestions-heading"
                tabIndex={allChocolateAddons.length > 1 ? 0 : undefined}
                className="no-scrollbar mt-2.5 flex min-w-0 max-w-full snap-x snap-proximity gap-2.5 overflow-x-auto touch-auto overscroll-x-contain pb-0.5"
              >
                {allChocolateAddons.slice(0, 3).map((addon) => {
                  const key = selectionKey(chocolateSelection(addon));
                  const alreadyInCartCount = cartItems.find(item => item.cartKey === key)?.quantity ?? 0;

                  return (
                    <div
                      key={addon.id}
                      className="flex w-[126px] shrink-0 snap-start flex-col rounded-xl border border-[#8A6838]/20 bg-[#FAF8F5] p-2"
                    >
                      <div className="flex h-12 w-full items-center justify-center rounded-lg bg-white p-1">
                        <CatalogImage
                          src={addon.image}
                          original={addon.originalImage}
                          loading="lazy"
                          decoding="async"
                          alt={addon.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <p className="mt-1.5 truncate text-[11px] font-medium text-[#22332B]">
                        {addon.name}
                      </p>
                      <p className="tabular-nums text-[11px] font-semibold text-[#2E5545]">
                        {formatBRL(addon.price)}
                      </p>
                      {alreadyInCartCount > 0 ? (
                        <div className="mt-1.5 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDecreaseChocolate(addon)}
                            aria-label={`Remover ${addon.name}`}
                            title="Diminuir ou remover chocolate"
                            className="cursor-pointer flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#9E2430]/30 bg-[#FDF0F2] text-[#9E2430] transition-colors hover:bg-[#9E2430] hover:text-white"
                          >
                            {alreadyInCartCount === 1 ? (
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddChocolate(addon)}
                            className="cursor-pointer h-7 flex-1 rounded-lg bg-[#2E5545] px-1 text-[11px] font-medium text-white transition-colors hover:bg-[#234336] whitespace-nowrap"
                          >
                            +1 ({alreadyInCartCount})
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddChocolate(addon)}
                          className="cursor-pointer mt-1.5 min-h-[30px] w-full rounded-lg border border-[#2E5545] bg-white py-1 text-[11px] font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 whitespace-nowrap"
                        >
                          + Adicionar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bag Total Summary */}
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#344C42]/14 bg-white px-4 py-3">
              <span className="text-xs font-medium text-[#4A5B52]">
                Total da sacola ({totalCartCount}{' '}
                {totalCartCount === 1 ? 'item' : 'itens'})
              </span>
              <span className="tabular-nums text-lg font-semibold text-[#22332B]">
                {formatCents(cartTotal)}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setAddedModalItem(null);
                  handleNavigateSection('catalogo');
                }}
                className="cursor-pointer min-h-[44px] w-full rounded-xl border border-[#2E5545] bg-white px-5 text-sm font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5"
              >
                Continuar comprando
              </button>

              <button
                type="button"
                onClick={() => {
                  setAddedModalItem(null);
                  setIsCartOpen(true);
                }}
                className="cursor-pointer min-h-[44px] w-full rounded-xl bg-[#2E5545] px-5 text-sm font-medium text-white transition-colors hover:bg-[#234336]"
              >
                Finalizar compra
              </button>
            </div>
          </div>
        </div>
      )}

      <CookieConsent
        isBannerVisible={cookiePreferences === null}
        isPreferencesOpen={isCookiePreferencesOpen}
        activePolicyDoc={activePolicyDoc}
        hasBottomStickyBar={Boolean(selectedProduct)}
        onEssentialOnly={saveCookiePreferences}
        onOpenPreferences={() => setIsCookiePreferencesOpen(true)}
        onClosePreferences={() => setIsCookiePreferencesOpen(false)}
        onClosePolicyDoc={() => {
          setActivePolicyDoc(null);
          if (POLICY_LINKS.some(policy => policy.hash === window.location.hash)) {
            window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
          }
        }}
      />

      {/* Floating WhatsApp Quick Button */}
      {!selectedProduct && (
        <a
          href={directWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Atendimento pelo WhatsApp"
          title="Fale conosco pelo WhatsApp"
          className="fixed right-4 bottom-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#16803D] text-white shadow-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16803D] sm:right-5 sm:bottom-5 sm:h-13 sm:w-13"
        >
          <svg
            className="h-6 w-6 fill-current sm:h-7 sm:w-7"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.5 7.5 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.3-.4v-.4c0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3Z" />
          </svg>
        </a>
      )}
    </div>
  );
}
