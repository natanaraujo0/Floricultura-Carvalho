export type CategoryId =
  | 'todos'
  | 'mais-vendidos'
  | 'baloes'
  | 'botoes'
  | 'buques'
  | 'buques-especiais'
  | 'cestas'
  | 'cestas-cafe'
  | 'chocolates'
  | 'pelucias';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
}

export interface RoseColorOption {
  id: string;
  label: string;
  swatchStyle: string;
}

export interface StemTier {
  count: number;
  label: string;
  price: number;
}

export interface ChocolateAddon {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  image?: string;
  originalImage?: string;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  categoryLabel: string;
  isBestseller?: boolean;
  isFeatured?: boolean;
  isPromo?: boolean;
  originalPrice?: number;
  shortDescription: string;
  fullDescription: string;
  basePrice: number | null;
  priceFrom?: boolean;
  image?: string;
  detailImage?: string;
  originalImage?: string;
  illustrationVariant?: 'cesta-cafe' | 'cesta-romantica' | 'pelucia-urso';
  colors?: RoseColorOption[];
  stemTiers?: StemTier[];
  includes: string[];
  availabilityNote: string;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  productName: string;
  categoryLabel: string;
  image?: string;
  originalImage?: string;
  illustrationVariant?: 'cesta-cafe' | 'cesta-romantica' | 'pelucia-urso';
  selectedColor?: string;
  needsColor?: true;
  selectedStems?: string;
  cardMessage?: string;
  addons: { id: string; name: string; priceCents: number; originalImage?: string }[];
  unitPriceCents: number;
  quantity: number;
}

export type DeliveryMethod = 'pickup' | 'uber-flash' | null;
