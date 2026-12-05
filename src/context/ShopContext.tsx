import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { io } from 'socket.io-client';
import {
  Product,
  ProductVariant,
  CartItem,
  Order,
  ChatMessage,
  UserProfile,
  LoyaltyAccount,
  ShippingAddress,
  PaymentMethod,
  ShippingCarrier,
  User,
  PromoCode,
  SavedAddress,
  ChatSession,
  DesignConfig,
  MaintenanceConfig,
  ShippingConfig,
  ClickCollectPickupSlot,
  MenuItemConfig,
  CatalogCategoryConfig
} from '../types';
import type { CustomCustomPage } from '../components/AdminVisualPageEditor';
import { MOCK_PRODUCTS } from '../data/mockProducts';
import { authFetch, clearAuthToken } from '../utils/authToken';
import {
  DEFAULT_SHIPPING_CONFIG,
  calculateCartWeightGrams,
  calculateCarrierQuote,
  estimateWeightGramsFromVolume
} from '../utils/shipping';
import {
  buildDefaultAttributesForProduct,
  formatVariantInlineLabel,
  getCartLineKey,
  getDefaultVariant,
  getEffectiveProductPrice,
  getEffectiveProductStock
} from '../utils/productVariants';

interface ShopContextType {
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  myOrders: Order[];
  promoCodes: PromoCode[];
  appliedPromo: PromoCode | null;
  loyalty: LoyaltyAccount;
  chatMessages: ChatMessage[];
  userProfile: UserProfile;
  isAdminMode: boolean;
  searchQuery: string;
  selectedCategory: string;
  selectedSubcategory: string;
  selectedTag: string;
  selectedBrand: string;
  currentPath: string;
  currentSearch: string;
  isCartOpen: boolean;
  isCheckoutOpen: boolean;
  isAiAdvisorOpen: boolean;
  isLoyaltyOpen: boolean;
  isChatOpen: boolean;
  isOrderTrackingOpen: boolean;
  isWishlistOpen: boolean;
  isFaqOpen: boolean;
  isLegalOpen: boolean;
  isAccountOpen: boolean;
  isCompareOpen: boolean;
  compareList: string[];
  selectedProductForDetail: Product | null;
  toastMessage: string | null;
  designConfig: DesignConfig;
  maintenanceConfig: MaintenanceConfig;
  shippingConfig: ShippingConfig;
  menuItems: MenuItemConfig[];
  catalogCategories: CatalogCategoryConfig[];
  customPages: CustomCustomPage[];

  navigate: (path: string) => void;
  setSearchQuery: (q: string) => void;
  setSelectedCategory: (c: string) => void;
  setSelectedSubcategory: (s: string) => void;
  setSelectedTag: (t: string) => void;
  setSelectedBrand: (b: string) => void;
  setAppliedPromo: (p: PromoCode | null) => void;
  setIsCartOpen: (open: boolean) => void;
  setIsCheckoutOpen: (open: boolean) => void;
  setIsAiAdvisorOpen: (open: boolean) => void;
  setIsLoyaltyOpen: (open: boolean) => void;
  setIsChatOpen: (open: boolean) => void;
  setIsOrderTrackingOpen: (open: boolean) => void;
  setIsWishlistOpen: (open: boolean) => void;
  setIsFaqOpen: (open: boolean) => void;
  setIsLegalOpen: (open: boolean) => void;
  setIsAccountOpen: (open: boolean) => void;
  accountAuthMode: 'login' | 'register';
  setAccountAuthMode: (mode: 'login' | 'register') => void;
  pendingCheckoutAfterAuth: boolean;
  setPendingCheckoutAfterAuth: (pending: boolean) => void;
  openAccountModal: (options?: { mode?: 'login' | 'register'; continueToCheckout?: boolean }) => void;
  setIsCompareOpen: (open: boolean) => void;
  setSelectedProductForDetail: (p: Product | null) => void;
  setIsAdminMode: (admin: boolean) => void;

  addToCart: (product: Product, quantity?: number, selectedVariant?: ProductVariant) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  updateCartQuantity: (productId: string, quantity: number, variantId?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  toggleCompare: (productId: string) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  validatePromoCode: (code: string, subtotal: number) => Promise<{ success: boolean; promo?: PromoCode; error?: string }>;
  createOrder: (
    address: ShippingAddress,
    paymentMethod: PaymentMethod,
    carrier: ShippingCarrier,
    promoCode?: string,
    honeypot?: string,
    pickupSlot?: ClickCollectPickupSlot,
    clickCollectPresenceConfirmed?: boolean,
    stripePaymentIntentId?: string
  ) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  validateClickCollectPickup: (orderId: string, actualPaymentMethod?: PaymentMethod) => Promise<Order | null>;
  refreshOrders: () => Promise<void>;
  updateProductStock: (productId: string, newStock: number) => Promise<void>;
  addProduct: (product: Omit<Product, 'id' | 'rating' | 'reviewsCount'>) => Promise<boolean>;
  updateProduct: (productId: string, updates: Partial<Product>) => Promise<boolean>;
  deleteProduct: (productId: string) => Promise<boolean>;
  sendChatMessage: (text: string, sender?: 'user' | 'bot' | 'pharmacist', meta?: { visitorName?: string; visitorEmail?: string }) => Promise<void>;
  updateUserProfile: (profile: Partial<UserProfile>, persistServer?: boolean) => Promise<void>;
  saveAddressesToAccount: (addresses: SavedAddress[]) => Promise<void>;
  updateMaintenanceConfig: (cfg: MaintenanceConfig) => Promise<boolean>;
  showToast: (msg: string) => void;
  currentUser: User | null;
  logoutUser: () => Promise<void>;
  setCurrentUser: (user: User | null) => void;
  setDesignConfig: React.Dispatch<React.SetStateAction<DesignConfig>>;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

function normalizePathname(raw: string): string {
  if (!raw) return '/';
  const [pathname] = raw.split('?');
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname || '/';
}

const INITIAL_FALLBACK_MENU_ITEMS: MenuItemConfig[] = [
  { id: 'm-1', label: 'Catalogue', path: '/', active: true, children: [] },
  { id: 'm-2', label: 'Routine -10%', path: '/routine', active: true, children: [] },
  { id: 'm-3', label: 'Express Photo/Liste', path: '/click-collect-express', active: true, children: [] },
  { id: 'm-4', label: 'Diagnostic', path: '/diagnostic', active: true, children: [] },
  { id: 'm-5', label: 'Rendez-vous', path: '/rendez-vous', active: true, children: [] },
  { id: 'm-6', label: 'Marques', path: '/marques', active: true, children: [] },
  { id: 'm-7', label: 'Promotions', path: '/promotions', active: true, children: [] },
  { id: 'm-8', label: 'Conseils Beauté & Santé', path: '/conseils', active: true, children: [] },
  { id: 'm-9', label: 'À propos', path: '/a-propos', active: true, children: [] },
  { id: 'm-10', label: 'Contact', path: '/contact', active: true, children: [] }
];

const INITIAL_FALLBACK_CATEGORIES: CatalogCategoryConfig[] = [
  {
    id: 'cat-maquillage-correcteur',
    name: 'Maquillage correcteur',
    active: true,
    subcategories: [
      { id: 'sub-mc-base', name: 'Base hydratante visage', active: true },
      { id: 'sub-mc-teint', name: 'Fonds de teint correcteurs', active: true },
      { id: 'sub-mc-cernes', name: 'Anti-cernes', active: true },
      { id: 'sub-mc-poudres', name: 'Poudres compactes et fixatrices', active: true },
      { id: 'sub-mc-cc', name: 'CC crème', active: true },
      { id: 'sub-mc-yeux', name: 'Maquillage des yeux', active: true },
      { id: 'sub-mc-corps', name: 'Maquillage correcteur corps et jambes', active: true },
      { id: 'sub-mc-2en1', name: 'Maquillage et traitements 2-en-1', active: true }
    ]
  },
  {
    id: 'cat-soins-visage',
    name: 'Soins du visage',
    active: true,
    subcategories: [
      { id: 'sub-sv-nettoyants', name: 'Nettoyants et démaquillants', active: true },
      { id: 'sub-sv-lotion', name: 'Lotion tonique', active: true },
      { id: 'sub-sv-hydratants', name: 'Hydratants', active: true },
      { id: 'sub-sv-serums', name: 'Sérums', active: true },
      { id: 'sub-sv-anti-age', name: 'Anti-âge et fermeté', active: true },
      { id: 'sub-sv-yeux', name: 'Yeux', active: true },
      { id: 'sub-sv-imperfections', name: 'Imperfections et peau à tendance acnéique', active: true },
      { id: 'sub-sv-taches', name: 'Taches pigmentaires et éclat', active: true },
      { id: 'sub-sv-sensibles', name: 'Peaux sensibles et atopiques', active: true },
      { id: 'sub-sv-exfoliants', name: 'Exfoliants, peelings et masques', active: true },
      { id: 'sub-sv-rougeurs', name: 'Anti-rougeurs', active: true },
      { id: 'sub-sv-traitements', name: 'Traitements ciblés', active: true },
      { id: 'sub-sv-coffret', name: 'Coffret', active: true }
    ]
  },
  {
    id: 'cat-soins-corps',
    name: 'Soins du corps',
    active: true,
    subcategories: [
      { id: 'sub-sc-hydratants', name: 'Hydratants et nourrissants', active: true },
      { id: 'sub-sc-seches', name: 'Peaux sèches, sensibles ou atopiques', active: true },
      { id: 'sub-sc-apaisants', name: 'Soins apaisants et anti-démangeaisons', active: true },
      { id: 'sub-sc-fermete', name: 'Fermeté', active: true },
      { id: 'sub-sc-cou', name: 'Cou et décolleté', active: true },
      { id: 'sub-sc-mains', name: 'Mains et soins ciblés', active: true },
      { id: 'sub-sc-eclaircissants', name: 'Éclaircissants', active: true },
      { id: 'sub-sc-traitements', name: 'Traitements ciblés', active: true },
      { id: 'sub-sc-hyperkeratose', name: 'Hyperkératose', active: true },
      { id: 'sub-sc-varices', name: 'Varices', active: true },
      { id: 'sub-sc-coffret', name: 'Coffret', active: true }
    ]
  },
  {
    id: 'cat-cheveux-cuir-chevelu',
    name: 'Cheveux et cuir chevelu',
    active: true,
    subcategories: [
      { id: 'sub-ch-shampoings', name: 'Shampoings', active: true },
      { id: 'sub-ch-apres-shampoings', name: 'Après-shampoings', active: true },
      { id: 'sub-ch-anti-chute', name: 'Soins anti-chute', active: true },
      { id: 'sub-ch-fortifiants', name: 'Soins fortifiants et volume', active: true },
      { id: 'sub-ch-sensible', name: 'Cuir chevelu sensible', active: true },
      { id: 'sub-ch-traitements', name: 'Traitements du cuir chevelu', active: true }
    ]
  },
  {
    id: 'cat-protection-solaire',
    name: 'Protection solaire',
    active: true,
    subcategories: [
      { id: 'sub-ps-visage', name: 'Protection solaire visage', active: true },
      { id: 'sub-ps-corps', name: 'Protection solaire corps', active: true },
      { id: 'sub-ps-apres-soleil', name: 'Après-soleil et réparation', active: true },
      { id: 'sub-ps-enfants', name: 'Enfants', active: true }
    ]
  },
  {
    id: 'cat-complements-alimentaires',
    name: 'Compléments alimentaires',
    active: true,
    subcategories: []
  },
  {
    id: 'cat-hygiene-soins-lavants',
    name: 'Hygiène et soins lavants',
    active: true,
    subcategories: [
      { id: 'sub-hy-visage', name: 'Nettoyants visage', active: true },
      { id: 'sub-hy-corps', name: 'Gels lavants corps', active: true },
      { id: 'sub-hy-bain', name: 'Huiles de bain', active: true },
      { id: 'sub-hy-intime', name: 'Hygiène intime', active: true },
      { id: 'sub-hy-deo', name: 'Déodorants', active: true },
      { id: 'sub-hy-levres', name: 'Baumes à lèvres', active: true },
      { id: 'sub-hy-pansements', name: 'Pansements', active: true },
      { id: 'sub-hy-traitements', name: 'Traitements', active: true },
      { id: 'sub-hy-cicatrisants', name: 'Soins cicatrisants', active: true }
    ]
  },
  {
    id: 'cat-bien-etre-confort',
    name: 'Bien-être et confort',
    active: true,
    subcategories: [
      { id: 'sub-be-articulaire', name: 'Confort articulaire et musculaire', active: true },
      { id: 'sub-be-cibles', name: 'Soins de confort ciblés', active: true }
    ]
  },
  {
    id: 'cat-bebe',
    name: 'Bébé',
    active: true,
    subcategories: [
      { id: 'sub-bb-soins', name: 'Soins bébé', active: true },
      { id: 'sub-bb-hygiene', name: 'Hygiène bébé', active: true }
    ]
  }
];

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  'Soin Visage': 'Soins du visage',
  'Corps & Cheveux': 'Soins du corps',
  Solaire: 'Protection solaire',
  'Compléments Alimentaires': 'Compléments alimentaires',
  'Bébé & Maman': 'Bébé',
  'Bio & Naturel': 'Soins du corps',
  'Hygiène & Santé': 'Hygiène et soins lavants'
};

function normalizeProduct(p: Product): Product {
  const fallback = MOCK_PRODUCTS.find(m => m.id === p.id);
  const mappedCategory = fallback?.category || LEGACY_CATEGORY_MAP[p.category] || p.category;
  const merged = {
    ...fallback,
    ...p,
    category: mappedCategory
  };
  const defAttrs = buildDefaultAttributesForProduct(merged);
  const variants = Array.isArray(p.variants)
    ? p.variants
    : (Array.isArray(fallback?.variants) ? fallback.variants : undefined);
  return {
    ...merged,
    price: Number(p.price ?? fallback?.price ?? 0),
    stock: Number(p.stock ?? fallback?.stock ?? 0),
    weightGrams:
      typeof p.weightGrams === 'number' && !Number.isNaN(p.weightGrams) && p.weightGrams > 0
        ? Math.round(p.weightGrams)
        : (fallback?.weightGrams ?? estimateWeightGramsFromVolume(p.volume || fallback?.volume, 200)),
    rating: typeof p.rating === 'number' && !Number.isNaN(p.rating) ? p.rating : (fallback?.rating ?? 4.8),
    reviewsCount: typeof p.reviewsCount === 'number' && !Number.isNaN(p.reviewsCount) ? p.reviewsCount : (fallback?.reviewsCount ?? 0),
    ingredients: Array.isArray(p.ingredients) ? p.ingredients : (fallback?.ingredients ?? []),
    tags: Array.isArray(p.tags) ? p.tags : (fallback?.tags ?? []),
    variety: p.variety?.trim() || defAttrs.variety,
    model: p.model?.trim() || defAttrs.model,
    colorName: p.colorName?.trim() || defAttrs.colorName,
    colorHex: p.colorHex?.trim() || defAttrs.colorHex,
    ...(variants && variants.length > 0 ? { variants } : {})
  };
}

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState<string>(() => normalizePathname(window.location.pathname));
  const [currentSearch, setCurrentSearch] = useState<string>(() => window.location.search || '');

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('myrlan_products');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeProduct);
      }
    } catch {
      // fallback
    }
    return MOCK_PRODUCTS;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('myrlan_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('myrlan_wishlist');
    return saved ? JSON.parse(saved) : [];
  });

  const [compareList, setCompareList] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('myrlan_compare');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [guestOrders, setGuestOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('myrlan_guest_orders');
    return saved ? JSON.parse(saved) : [];
  });

  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([
    { id: 'promo-1', code: 'MYRLANE10', discountPercent: 10, minOrder: 0, description: '10% sur toute la boutique', active: true }
  ]);
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);

  const [loyalty, setLoyalty] = useState<LoyaltyAccount>(() => {
    const saved = localStorage.getItem('myrlan_loyalty');
    return saved ? JSON.parse(saved) : {
      points: 120,
      tier: 'Silver',
      history: [
        { id: 'h1', date: '2026-11-19', description: 'Bonus de bienvenue', points: 50 },
        { id: 'h2', date: '2026-11-19', description: 'Achat commande #ORD-9842', points: 70 }
      ]
    };
  });

  const [chatSessionId] = useState<string>(() => {
    const existing = localStorage.getItem('myrlan_chat_session_id');
    if (existing) return existing;
    const generated = `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('myrlan_chat_session_id', generated);
    return generated;
  });

  const welcomeChatMessage: ChatMessage = useMemo(() => ({
    id: 'msg-welcome',
    sender: 'pharmacist',
    senderName: 'Claire (Conseillère Myrlan)',
    text: 'Bonjour ! Je suis Claire, conseillère parapharmacie chez Myrlan. Avez-vous une question sur nos produits ou besoin d\'une recommandation pour votre routine ?',
    timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  }), []);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('myrlan_chat');
    return saved ? JSON.parse(saved) : [
      {
        id: 'msg-welcome',
        sender: 'pharmacist',
        senderName: 'Claire (Conseillère Myrlan)',
        text: 'Bonjour ! Je suis Claire, conseillère parapharmacie chez Myrlan. Avez-vous une question sur nos produits ou besoin d\'une recommandation pour votre routine ?',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('myrlan_profile');
    return saved ? JSON.parse(saved) : {
      name: '',
      email: '',
      skinType: 'Mixte à sensible',
      concerns: ['Hydratation', 'Éclat du teint'],
      savedAddresses: []
    };
  });

  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const currentUserRef = useRef<User | null>(null);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategoryState] = useState<string>('Tous');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('Toutes');
  const setSelectedCategory = useCallback((cat: string) => {
    setSelectedCategoryState(cat);
    setSelectedSubcategory('Toutes');
  }, []);
  const [selectedTag, setSelectedTag] = useState<string>('Tous');
  const [selectedBrand, setSelectedBrand] = useState<string>('Toutes');

  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isAiAdvisorOpen, setIsAiAdvisorOpen] = useState<boolean>(false);
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState<boolean>(false);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [isOrderTrackingOpen, setIsOrderTrackingOpen] = useState<boolean>(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState<boolean>(false);
  const [isFaqOpen, setIsFaqOpen] = useState<boolean>(false);
  const [isLegalOpen, setIsLegalOpen] = useState<boolean>(false);
  const [isAccountOpen, setIsAccountOpen] = useState<boolean>(false);
  const [accountAuthMode, setAccountAuthMode] = useState<'login' | 'register'>('login');
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState<boolean>(false);
  const openAccountModal = useCallback((options?: { mode?: 'login' | 'register'; continueToCheckout?: boolean }) => {
    setAccountAuthMode(options?.mode || 'login');
    setPendingCheckoutAfterAuth(Boolean(options?.continueToCheckout));
    setIsAccountOpen(true);
  }, []);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [designConfig, setDesignConfig] = useState<DesignConfig>({
    activeHeroId: 'officine_navy',
    customBadge: '',
    customTitle: '',
    customSubtitle: '',
    customPrimaryCtaLabel: '',
    showTrustBar: true
  });

  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceConfig>({
    enabled: false,
    message: 'Notre parapharmacie fait peau neuve pour mieux vous servir. Nous serons de retour très prochainement.'
  });

  const [shippingConfig, setShippingConfig] = useState<ShippingConfig>(DEFAULT_SHIPPING_CONFIG);
  const [menuItems, setMenuItems] = useState<MenuItemConfig[]>(INITIAL_FALLBACK_MENU_ITEMS);
  const [catalogCategories, setCatalogCategories] = useState<CatalogCategoryConfig[]>(INITIAL_FALLBACK_CATEGORIES);
  const [customPages, setCustomPages] = useState<CustomCustomPage[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // History API navigation
  const navigate = useCallback((rawPath: string) => {
    const [rawPathname, rawSearch] = rawPath.split('?');
    const cleanPath = normalizePathname(rawPathname);
    const cleanSearch = rawSearch ? `?${rawSearch}` : '';
    const fullUrl = `${cleanPath}${cleanSearch}`;

    if (window.location.pathname + window.location.search !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setCurrentPath(cleanPath);
    setCurrentSearch(cleanSearch);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
      setCurrentSearch(window.location.search || '');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync URL query params (?categorie=...&sous_categorie=...) into catalog filter state
  useEffect(() => {
    if (currentPath !== '/' || !currentSearch) return;
    const params = new URLSearchParams(currentSearch);
    const catParam = params.get('categorie');
    const subParam = params.get('sous_categorie');
    if (catParam) {
      setSelectedCategoryState(catParam);
      setSelectedSubcategory(subParam || 'Toutes');
    } else if (subParam) {
      setSelectedSubcategory(subParam);
    }
  }, [currentPath, currentSearch]);

  // Derived states synchronized with URL
  const isAdminMode = currentPath === '/admin';
  const setIsAdminMode = useCallback((admin: boolean) => {
    navigate(admin ? '/admin' : '/');
  }, [navigate]);

  const selectedProductForDetail = useMemo(() => {
    if (!currentPath.startsWith('/produit/')) return null;
    const key = decodeURIComponent(currentPath.replace('/produit/', ''));
    return products.find(p => p.slug === key || p.id === key) || null;
  }, [currentPath, products]);

  const setSelectedProductForDetail = useCallback((p: Product | null) => {
    if (p) {
      navigate(`/produit/${encodeURIComponent(p.slug || p.id)}`);
    } else if (currentPath.startsWith('/produit/')) {
      navigate('/');
    }
  }, [navigate, currentPath]);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await authFetch('/api/orders');
      if (res.status === 401) {
        setOrders([]);
        if (currentUserRef.current) {
          clearAuthToken();
          currentUserRef.current = null;
          setCurrentUserState(null);
          showToast('Votre session a expiré, veuillez vous reconnecter.');
        }
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
      }
    } catch (err) {
      console.warn('Orders fetch error:', err);
    }
  }, [showToast]);

  const setCurrentUser = useCallback((user: User | null) => {
    currentUserRef.current = user;
    setCurrentUserState(user);
    if (user) {
      setUserProfile(prev => ({
        ...prev,
        name: user.name,
        email: user.email,
        skinType: user.skinType || prev.skinType,
        concerns: user.concerns || prev.concerns,
        savedAddresses: user.savedAddresses || prev.savedAddresses || []
      }));
      refreshOrders();
    } else {
      setOrders([]);
    }
  }, [refreshOrders]);

  const logoutUser = useCallback(async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearAuthToken();
    currentUserRef.current = null;
    setCurrentUserState(null);
    setOrders([]);
    if (currentPath === '/admin') {
      navigate('/');
    }
    showToast('Vous avez été déconnecté avec succès.');
  }, [currentPath, navigate, showToast]);

  // Initial data & authenticated session bootstrap
  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) setProducts(data.map(normalizeProduct));
      })
      .catch(() => {});

    fetch('/api/promos')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setPromoCodes(data);
      })
      .catch(() => {});

    fetch('/api/design/public')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data === 'object' && data.activeHeroId) {
          setDesignConfig(data);
        }
      })
      .catch(() => {});

    fetch('/api/maintenance')
      .then(res => res.json())
      .then(data => {
        if (data && data.success && data.maintenance) {
          setMaintenanceConfig(data.maintenance);
        }
      })
      .catch(() => {});

    fetch('/api/shipping/public')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data === 'object' && data.carriers) {
          setShippingConfig(data);
        }
      })
      .catch(() => {});

    fetch('/api/menu')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setMenuItems(data.items);
        }
      })
      .catch(() => {});

    fetch('/api/categories')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data?.categories) && data.categories.length > 0) {
          setCatalogCategories(data.categories);
        }
      })
      .catch(() => {});

    fetch('/api/custom-pages')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data?.pages)) {
          setCustomPages(data.pages);
        }
      })
      .catch(() => {});

    authFetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        } else {
          setOrders([]);
        }
      })
      .catch(() => {});

    // Hydrate persisted live chat session & migrate any pre-existing unsynced local user messages
    authFetch(`/api/chat/session/${encodeURIComponent(chatSessionId)}`)
      .then(res => res.json())
      .then(async (data) => {
        if (data.success && data.session && Array.isArray(data.session.messages) && data.session.messages.length > 0) {
          setChatMessages([welcomeChatMessage, ...data.session.messages]);
        } else if (!localStorage.getItem('myrlan_chat_migrated')) {
          localStorage.setItem('myrlan_chat_migrated', '1');
          const savedRaw = localStorage.getItem('myrlan_chat');
          if (savedRaw) {
            try {
              const localMsgs = JSON.parse(savedRaw) as ChatMessage[];
              const unsentUserMsgs = localMsgs.filter(m => m.sender === 'user' && m.text?.trim());
              if (unsentUserMsgs.length > 0) {
                let latestSession: ChatSession | null = null;
                for (const m of unsentUserMsgs) {
                  const postRes = await authFetch(`/api/chat/session/${encodeURIComponent(chatSessionId)}/messages`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: m.text, timestamp: m.timestamp })
                  });
                  const postData = await postRes.json();
                  if (postData.success && postData.session) latestSession = postData.session;
                }
                if (latestSession) {
                  setChatMessages([welcomeChatMessage, ...latestSession.messages]);
                }
              }
            } catch {
              // ignore
            }
          }
        }
      })
      .catch(() => {});
  }, [setCurrentUser, chatSessionId, welcomeChatMessage]);

  // Real-time WebSocket live updates from server
  useEffect(() => {
    const socket = io();

    socket.on('products-updated', (updatedProducts: Product[]) => {
      if (Array.isArray(updatedProducts)) {
        setProducts(updatedProducts.map(normalizeProduct));
      }
    });

    socket.on('promos-updated', (updatedPromos: PromoCode[]) => {
      setPromoCodes(updatedPromos);
    });

    socket.on('connect', () => {
      if (currentUserRef.current) {
        refreshOrders();
      }
    });

    socket.on('order-created', (createdOrder: Order) => {
      if (createdOrder && createdOrder.id && currentUserRef.current?.role === 'admin') {
        setOrders(prev => [createdOrder, ...prev.filter(o => o.id !== createdOrder.id)]);
      }
    });

    socket.on('orders-updated', () => {
      if (currentUserRef.current) {
        refreshOrders();
      }
    });

    const handleWindowFocusOrVisible = () => {
      if (document.visibilityState === 'visible' && currentUserRef.current) {
        refreshOrders();
      }
    };
    window.addEventListener('focus', handleWindowFocusOrVisible);
    document.addEventListener('visibilitychange', handleWindowFocusOrVisible);

    socket.on('stock-updated', ({ productId, stock }: { productId: string; stock: number }) => {
      setProducts(prev => prev.map(p => p.id === productId ? { ...p, stock } : p));
    });

    socket.on('order-status-updated', ({ orderId, status }: { orderId: string; status: Order['status'] }) => {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      setGuestOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    });

    socket.on('order-updated', (updatedOrder: Order) => {
      if (updatedOrder && updatedOrder.id) {
        setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));
        setGuestOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));
      }
    });

    socket.on('chat-session-updated', (session: ChatSession) => {
      if (session && session.id === chatSessionId && Array.isArray(session.messages)) {
        setChatMessages([welcomeChatMessage, ...session.messages]);
      }
    });

    socket.on('design-updated', (updatedDesign: DesignConfig) => {
      if (updatedDesign && updatedDesign.activeHeroId) {
        setDesignConfig(updatedDesign);
      }
    });

    socket.on('maintenance-updated', (updatedMaint: MaintenanceConfig) => {
      if (updatedMaint && typeof updatedMaint === 'object') {
        setMaintenanceConfig(updatedMaint);
      }
    });

    socket.on('shipping-config-updated', (updatedShipping: ShippingConfig) => {
      if (updatedShipping && typeof updatedShipping === 'object' && updatedShipping.carriers) {
        setShippingConfig(updatedShipping);
      }
    });

    socket.on('menu-updated', (updatedMenu: MenuItemConfig[]) => {
      if (Array.isArray(updatedMenu)) {
        setMenuItems(updatedMenu);
      }
    });

    socket.on('categories-updated', (updatedCategories: CatalogCategoryConfig[]) => {
      if (Array.isArray(updatedCategories)) {
        setCatalogCategories(updatedCategories);
      }
    });

    socket.on('custom-pages-updated', (updatedPages: CustomCustomPage[]) => {
      if (Array.isArray(updatedPages)) {
        setCustomPages(updatedPages);
      }
    });

    return () => {
      window.removeEventListener('focus', handleWindowFocusOrVisible);
      document.removeEventListener('visibilitychange', handleWindowFocusOrVisible);
      socket.disconnect();
    };
  }, [refreshOrders, chatSessionId, welcomeChatMessage]);

  useEffect(() => {
    localStorage.setItem('myrlan_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('myrlan_cart', JSON.stringify(cart));
    if (appliedPromo?.code?.toUpperCase() === 'PACKROUTINE10' && cart.length < 3) {
      setAppliedPromo(null);
      showToast('La remise Pack Routine (-10%) nécessite au moins 3 soins différents dans le panier.');
    }
  }, [cart, appliedPromo, showToast]);

  useEffect(() => {
    localStorage.setItem('myrlan_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('myrlan_compare', JSON.stringify(compareList));
  }, [compareList]);

  useEffect(() => {
    localStorage.setItem('myrlan_guest_orders', JSON.stringify(guestOrders));
  }, [guestOrders]);

  useEffect(() => {
    localStorage.setItem('myrlan_loyalty', JSON.stringify(loyalty));
  }, [loyalty]);

  useEffect(() => {
    localStorage.setItem('myrlan_chat', JSON.stringify(chatMessages));
  }, [chatMessages]);

  useEffect(() => {
    localStorage.setItem('myrlan_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  const myOrders = useMemo(() => {
    if (currentUser) {
      const emailLower = currentUser.email.toLowerCase();
      const matchingGuest = guestOrders.filter(
        g =>
          (g.userId && g.userId === currentUser.id) ||
          g.shippingAddress?.email?.toLowerCase() === emailLower
      );
      const base = currentUser.role === 'admin'
        ? orders.filter(
            o => o.userId === currentUser.id || o.shippingAddress?.email?.toLowerCase() === emailLower
          )
        : orders;
      if (matchingGuest.length === 0) return base;
      const seen = new Set(base.map(o => o.id));
      return [...base, ...matchingGuest.filter(g => !seen.has(g.id))];
    }
    return guestOrders;
  }, [currentUser, orders, guestOrders]);

  const addToCart = (product: Product, quantity = 1, selectedVariant?: ProductVariant) => {
    const activeVariant = selectedVariant || getDefaultVariant(product);
    const availableStock = getEffectiveProductStock(product, activeVariant);
    if (availableStock <= 0) {
      showToast(`Désolé, ${product.name} est actuellement en rupture de stock.`);
      return;
    }
    const targetKey = getCartLineKey(product.id, activeVariant?.id);
    setCart(prev => {
      const existing = prev.find(
        item => getCartLineKey(item.product.id, item.selectedVariant?.id) === targetKey
      );
      if (existing) {
        const newQty = Math.min(availableStock, existing.quantity + quantity);
        return prev.map(item =>
          getCartLineKey(item.product.id, item.selectedVariant?.id) === targetKey
            ? { ...item, product, selectedVariant: activeVariant, quantity: newQty }
            : item
        );
      }
      return [
        ...prev,
        {
          product,
          quantity: Math.min(availableStock, quantity),
          ...(activeVariant ? { selectedVariant: activeVariant } : {})
        }
      ];
    });
    const variantNote = activeVariant ? formatVariantInlineLabel(product, activeVariant) : '';
    showToast(
      variantNote
        ? `${product.name} (${variantNote}) ajouté au panier !`
        : `${product.name} ajouté au panier avec succès !`
    );
  };

  const removeFromCart = (productId: string, variantId?: string) => {
    const targetKey = getCartLineKey(productId, variantId);
    setCart(prev =>
      prev.filter(item => getCartLineKey(item.product.id, item.selectedVariant?.id) !== targetKey)
    );
    showToast('Article retiré du panier.');
  };

  const updateCartQuantity = (productId: string, quantity: number, variantId?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    const targetKey = getCartLineKey(productId, variantId);
    const product = products.find(p => p.id === productId);
    const matchedVariant = variantId && product?.variants
      ? product.variants.find(v => v.id === variantId)
      : undefined;
    const maxStock = product ? getEffectiveProductStock(product, matchedVariant) : 99;
    const finalQty = Math.min(Math.max(1, maxStock), quantity);

    setCart(prev => prev.map(item =>
      getCartLineKey(item.product.id, item.selectedVariant?.id) === targetKey
        ? { ...item, quantity: finalQty }
        : item
    ));
  };

  const clearCart = () => {
    setCart([]);
    setAppliedPromo(null);
  };

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => {
      const exists = prev.includes(productId);
      if (exists) {
        showToast('Article retiré de vos favoris.');
        return prev.filter(id => id !== productId);
      }
      showToast('Article ajouté à vos favoris !');
      return [...prev, productId];
    });
  };

  const toggleCompare = (productId: string) => {
    if (compareList.includes(productId)) {
      setCompareList(prev => prev.filter(id => id !== productId));
      showToast('Produit retiré du comparateur.');
      return;
    }
    if (compareList.length >= 4) {
      showToast('Maximum 4 produits dans le comparateur. Retirez-en un pour en ajouter un autre.');
      return;
    }
    const target = products.find(p => p.id === productId);
    const nextCount = compareList.length + 1;
    setCompareList(prev => [...prev, productId]);
    showToast(`${target ? target.name : 'Produit'} ajouté au comparateur (${nextCount}/4).`);
  };

  const removeFromCompare = (productId: string) => {
    setCompareList(prev => {
      const next = prev.filter(id => id !== productId);
      if (next.length === 0) setIsCompareOpen(false);
      return next;
    });
  };

  const clearCompare = () => {
    setCompareList([]);
    setIsCompareOpen(false);
    showToast('Comparateur vidé.');
  };

  const validatePromoCode = async (code: string, subtotal: number) => {
    try {
      const res = await authFetch('/api/promos/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal })
      });
      const data = await res.json();
      if (data.success && data.promo) {
        setAppliedPromo(data.promo);
        return { success: true, promo: data.promo as PromoCode };
      }
      return { success: false, error: data.error || 'Code promo invalide.' };
    } catch {
      return { success: false, error: 'Impossible de vérifier le code promo.' };
    }
  };

  const updateProductStock = async (productId: string, newStock: number) => {
    const validatedStock = Math.max(0, newStock);
    try {
      const res = await authFetch(`/api/products/${productId}/stock`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: validatedStock })
      });
      const data = await res.json();
      if (data.success) {
        setProducts(prev => prev.map(p => p.id === productId ? { ...p, stock: validatedStock } : p));
        showToast('Stock synchronisé sur le serveur en temps réel.');
      } else {
        showToast(data.error || 'Action réservée à l’administrateur.');
      }
    } catch {
      showToast('Erreur réseau lors de la mise à jour du stock.');
    }
  };

  const addProduct = async (newProdData: Omit<Product, 'id' | 'rating' | 'reviewsCount'>): Promise<boolean> => {
    try {
      const res = await authFetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProdData)
      });
      const data = await res.json();
      if (data.success && data.product) {
        setProducts(prev => {
          const exists = prev.some(p => p.id === data.product.id);
          return exists ? prev : [data.product, ...prev];
        });
        showToast('Nouveau produit enregistré sur le serveur avec succès !');
        return true;
      } else {
        showToast(data.error || 'Action réservée à l’administrateur.');
        return false;
      }
    } catch {
      showToast('Erreur de connexion au serveur.');
      return false;
    }
  };

  const updateProduct = async (productId: string, updates: Partial<Product>) => {
    try {
      const res = await authFetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success && data.product) {
        setProducts(prev => prev.map(p => p.id === productId ? data.product : p));
        showToast('Produit mis à jour avec succès.');
        return true;
      }
      showToast(data.error || 'Erreur lors de la modification.');
      return false;
    } catch {
      showToast('Erreur réseau.');
      return false;
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      const res = await authFetch(`/api/products/${productId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setProducts(prev => prev.filter(p => p.id !== productId));
        showToast('Produit supprimé du catalogue.');
        return true;
      }
      showToast(data.error || 'Erreur lors de la suppression.');
      return false;
    } catch {
      showToast('Erreur réseau.');
      return false;
    }
  };

  const createOrder = async (
    address: ShippingAddress,
    paymentMethod: PaymentMethod,
    carrier: ShippingCarrier,
    promoCode?: string,
    honeypot?: string,
    pickupSlot?: ClickCollectPickupSlot,
    clickCollectPresenceConfirmed?: boolean,
    stripePaymentIntentId?: string
  ): Promise<Order> => {
    const effectiveCode = promoCode || appliedPromo?.code;
    const subtotal = cart.reduce(
      (acc, item) => acc + getEffectiveProductPrice(item.product, item.selectedVariant) * item.quantity,
      0
    );
    const isRoutinePack = effectiveCode?.toUpperCase() === 'PACKROUTINE10' && cart.length >= 3;
    const matchingPromo = isRoutinePack
      ? {
          id: 'pack-routine-10',
          code: 'PACKROUTINE10',
          discountPercent: 10,
          minOrder: 0,
          description: 'Remise Pack Routine Matin / Soir (3+ soins)',
          active: true
        }
      : effectiveCode
        ? promoCodes.find(p => p.code.toUpperCase() === effectiveCode.toUpperCase() && p.active && subtotal >= p.minOrder)
        : undefined;
    const discountAmount = matchingPromo ? Number(((subtotal * matchingPromo.discountPercent) / 100).toFixed(2)) : 0;
    const { totalWeightGrams } = calculateCartWeightGrams(cart, shippingConfig);
    const quote = calculateCarrierQuote(carrier, subtotal, totalWeightGrams, shippingConfig);
    const shippingFee = quote.price;
    const totalAmount = Number(Math.max(0, subtotal - discountAmount + shippingFee).toFixed(2));
    const pointsEarned = Math.floor(totalAmount);

    const payload: Order = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      items: [...cart],
      subtotal: Number(subtotal.toFixed(2)),
      discountAmount,
      shippingFee,
      totalWeightGrams,
      promoCode: matchingPromo?.code,
      totalAmount,
      shippingAddress: address,
      paymentMethod,
      paymentStatus: paymentMethod === 'card' ? 'paid' : 'pending_store',
      ...(stripePaymentIntentId ? { stripePaymentIntentId } : {}),
      carrier,
      ...(carrier === 'click_and_collect' && pickupSlot ? { pickupSlot } : {}),
      ...(carrier === 'click_and_collect' ? { clickCollectPresenceConfirmed: Boolean(clickCollectPresenceConfirmed) } : {}),
      invoiceGenerated: carrier !== 'click_and_collect',
      status: 'En préparation',
      trackingNumber: `FR${Math.floor(100000000 + Math.random() * 900000000)}`,
      loyaltyPointsEarned: pointsEarned
    };

    const res = await authFetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, website: honeypot || '' })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      clearAuthToken();
      currentUserRef.current = null;
      setCurrentUserState(null);
      setOrders([]);
      throw new Error(data?.error || 'Vous devez créer votre espace client ou vous connecter avant de passer votre commande.');
    }
    if (!res.ok || !data?.success || !data?.order) {
      throw new Error(data?.error || 'Impossible de valider votre commande. Vérifiez les quantités ou le mode de paiement.');
    }
    const finalOrder: Order = data.order;

    setProducts(prev => {
      const updated = [...prev];
      finalOrder.items.forEach(cartItem => {
        const idx = updated.findIndex(p => p.id === cartItem.product.id);
        if (idx !== -1) {
          const prod = updated[idx];
          if (Array.isArray(prod.variants) && prod.variants.length > 0 && cartItem.selectedVariant?.id) {
            const nextVariants = prod.variants.map(v =>
              v.id === cartItem.selectedVariant?.id
                ? { ...v, stock: Math.max(0, Number(v.stock || 0) - cartItem.quantity) }
                : v
            );
            const totalStock = nextVariants.reduce((s, v) => s + Math.max(0, Number(v.stock || 0)), 0);
            updated[idx] = { ...prod, variants: nextVariants, stock: totalStock };
          } else {
            updated[idx] = { ...prod, stock: Math.max(0, prod.stock - cartItem.quantity) };
          }
        }
      });
      return updated;
    });

    if (finalOrder.userId && currentUserRef.current) {
      setOrders(prev => [finalOrder, ...prev.filter(o => o.id !== finalOrder.id)]);
      if (currentUserRef.current.role === 'admin') {
        refreshOrders();
      }
    } else {
      setGuestOrders(prev => [finalOrder, ...prev.filter(o => o.id !== finalOrder.id)]);
      if (currentUserRef.current && !finalOrder.userId) {
        // Token was no longer valid on server during checkout; reconcile client auth state so guestOrders stays visible
        clearAuthToken();
        currentUserRef.current = null;
        setCurrentUserState(null);
        setOrders([]);
      }
    }

    setLoyalty(prev => {
      const newPoints = prev.points + finalOrder.loyaltyPointsEarned;
      let newTier: 'Bronze' | 'Silver' | 'Gold' = prev.tier;
      if (newPoints >= 500) newTier = 'Gold';
      else if (newPoints >= 200) newTier = 'Silver';

      return {
        points: newPoints,
        tier: newTier,
        history: [
          {
            id: `h-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            description: `Achat commande ${finalOrder.id}`,
            points: finalOrder.loyaltyPointsEarned
          },
          ...prev.history
        ]
      };
    });

    clearCart();

    showToast(`Commande ${finalOrder.id} validée avec succès ! +${finalOrder.loyaltyPointsEarned} points fidélité.`);
    return finalOrder;
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      const res = await authFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success) {
        setOrders(prev => prev.map(o => o.id === orderId ? (data.order || { ...o, status }) : o));
        showToast(`Statut de la commande ${orderId} mis à jour : ${status}`);
      } else {
        showToast(data.error || 'Action réservée à l’administrateur.');
      }
    } catch {
      showToast('Erreur réseau lors de la mise à jour.');
    }
  };

  const validateClickCollectPickup = async (
    orderId: string,
    actualPaymentMethod?: PaymentMethod
  ): Promise<Order | null> => {
    try {
      const res = await authFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/validate-pickup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actualPaymentMethod })
      });
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        const updated: Order = data.order;
        setOrders(prev => prev.map(o => o.id === orderId ? updated : o));
        setGuestOrders(prev => prev.map(o => o.id === orderId ? updated : o));
        showToast(`Retrait Click & Collect validé et facture ${updated.invoiceNumber || `FAC-${updated.id}`} générée.`);
        return updated;
      }
      showToast(data.error || 'Impossible de valider ce retrait Click & Collect.');
      return null;
    } catch {
      showToast('Erreur réseau lors de la validation du retrait.');
      return null;
    }
  };

  const sendChatMessage = async (
    text: string,
    sender: 'user' | 'bot' | 'pharmacist' = 'user',
    meta?: { visitorName?: string; visitorEmail?: string }
  ) => {
    const cleanText = text.trim();
    if (!cleanText) return;

    const timestamp = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const optimisticMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender,
      senderName: sender === 'user' ? (meta?.visitorName || currentUser?.name || 'Vous') : 'Claire (Conseillère Myrlan)',
      text: cleanText,
      timestamp
    };
    setChatMessages(prev => [...prev, optimisticMsg]);

    if (sender === 'user') {
      try {
        const res = await authFetch(`/api/chat/session/${encodeURIComponent(chatSessionId)}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            timestamp,
            visitorName: meta?.visitorName || currentUser?.name || userProfile.name || undefined,
            visitorEmail: meta?.visitorEmail || currentUser?.email || userProfile.email || undefined
          })
        });
        const data = await res.json();
        if (data.success && data.session && Array.isArray(data.session.messages)) {
          setChatMessages([welcomeChatMessage, ...data.session.messages]);
          localStorage.setItem('myrlan_chat_migrated', '1');
        }
      } catch {
        showToast('Impossible de joindre le serveur de messagerie.');
      }
    }
  };

  const updateUserProfile = async (profile: Partial<UserProfile>, persistServer = true) => {
    setUserProfile(prev => ({ ...prev, ...profile }));
    if (persistServer && currentUser) {
      try {
        const res = await authFetch('/api/account/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile)
        });
        const data = await res.json();
        if (data.success && data.user) {
          setCurrentUserState(data.user);
        }
      } catch {
        // ignore
      }
    }
    showToast('Profil et préférences mis à jour avec succès.');
  };

  const saveAddressesToAccount = async (addresses: SavedAddress[]) => {
    await updateUserProfile({ savedAddresses: addresses }, true);
  };

  const updateMaintenanceConfig = useCallback(async (cfg: MaintenanceConfig) => {
    try {
      const res = await authFetch('/api/admin/maintenance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg)
      });
      const data = await res.json();
      if (data.success && data.maintenance) {
        setMaintenanceConfig(data.maintenance);
        showToast('Configuration du mode maintenance enregistrée.');
        return true;
      }
      showToast(data.error || 'Erreur lors de la mise à jour du mode maintenance.');
      return false;
    } catch {
      showToast('Erreur réseau lors de la mise à jour.');
      return false;
    }
  }, [showToast]);

  return (
    <ShopContext.Provider
      value={{
        products,
        cart,
        wishlist,
        orders,
        myOrders,
        promoCodes,
        appliedPromo,
        loyalty,
        chatMessages,
        userProfile,
        isAdminMode,
        searchQuery,
        selectedCategory,
        selectedSubcategory,
        selectedTag,
        selectedBrand,
        currentPath,
        currentSearch,
        isCartOpen,
        isCheckoutOpen,
        isAiAdvisorOpen,
        isLoyaltyOpen,
        isChatOpen,
        isOrderTrackingOpen,
        isWishlistOpen,
        isFaqOpen,
        isLegalOpen,
        isAccountOpen,
        isCompareOpen,
        compareList,
        selectedProductForDetail,
        toastMessage,
        designConfig,
        maintenanceConfig,
        shippingConfig,
        menuItems,
        catalogCategories,
        customPages,
        navigate,
        setSearchQuery,
        setSelectedCategory,
        setSelectedSubcategory,
        setSelectedTag,
        setSelectedBrand,
        setAppliedPromo,
        setIsCartOpen,
        setIsCheckoutOpen,
        setIsAiAdvisorOpen,
        setIsLoyaltyOpen,
        setIsChatOpen,
        setIsOrderTrackingOpen,
        setIsWishlistOpen,
        setIsFaqOpen,
        setIsLegalOpen,
        setIsAccountOpen,
        accountAuthMode,
        setAccountAuthMode,
        pendingCheckoutAfterAuth,
        setPendingCheckoutAfterAuth,
        openAccountModal,
        setIsCompareOpen,
        setSelectedProductForDetail,
        setIsAdminMode,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        toggleWishlist,
        toggleCompare,
        removeFromCompare,
        clearCompare,
        validatePromoCode,
        createOrder,
        updateOrderStatus,
        validateClickCollectPickup,
        refreshOrders,
        updateProductStock,
        addProduct,
        updateProduct,
        deleteProduct,
        sendChatMessage,
        updateUserProfile,
        saveAddressesToAccount,
        updateMaintenanceConfig,
        showToast,
        currentUser,
        logoutUser,
        setCurrentUser,
        setDesignConfig
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used within a ShopProvider');
  return context;
};
