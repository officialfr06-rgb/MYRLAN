import React, { useMemo, useRef } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Star,
  ShoppingBag,
  ShieldCheck,
  RefreshCw,
  Headphones,
  Leaf,
  Sparkles,
  Sun,
  Pill,
  Droplets,
  Baby
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { CATEGORIES } from '../data/mockProducts';
import {
  getDefaultVariant,
  getEffectiveProductImage,
  getEffectiveProductPrice,
  getEffectiveProductStock
} from '../utils/productVariants';
import promoBeautyImg from '../assets/images/promo_beauty_skincare_1796505207311.jpg';
import promoSupplementsImg from '../assets/images/promo_supplements_vitality_1796505207424.jpg';

const getCategoryFallbackIcon = (catName: string) => {
  const lower = catName.toLowerCase();
  if (lower.includes('solaire') || lower.includes('uv')) return Sun;
  if (lower.includes('complément') || lower.includes('complement') || lower.includes('santé')) return Pill;
  if (lower.includes('bébé') || lower.includes('bebe') || lower.includes('maman')) return Baby;
  if (lower.includes('hygiène') || lower.includes('hygiene') || lower.includes('lavant') || lower.includes('corps')) return Droplets;
  if (lower.includes('bien-être') || lower.includes('bien-etre') || lower.includes('bio')) return Leaf;
  return Sparkles;
};

export const HomeShowcaseSections: React.FC = () => {
  const {
    products,
    catalogCategories,
    selectedCategory,
    setSelectedCategory,
    setSelectedSubcategory,
    setSelectedTag,
    wishlist,
    toggleWishlist,
    addToCart,
    setSelectedProductForDetail
  } = useShop();

  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const bestSellersScrollRef = useRef<HTMLDivElement>(null);

  // Strictly use the existing store categories without modifying or renaming any
  const activeCategories = useMemo(() => {
    const activeNames = catalogCategories.filter(c => c.active).map(c => c.name);
    return activeNames.length > 0 ? activeNames : CATEGORIES.filter(c => c !== 'Tous');
  }, [catalogCategories]);

  // Associate each existing category with a real product image from that category
  const categoryCards = useMemo(() => {
    return activeCategories.map(catName => {
      const normalized = catName.trim().toLowerCase();
      const matchedProduct = products.find(
        p => String(p.category || '').trim().toLowerCase() === normalized && Boolean(p.image)
      );
      return {
        name: catName,
        image: matchedProduct ? getEffectiveProductImage(matchedProduct, getDefaultVariant(matchedProduct)) : ''
      };
    });
  }, [activeCategories, products]);

  // Best-sellers derived from real catalog products
  const bestSellers = useMemo(() => {
    if (!products || products.length === 0) return [];
    const sorted = [...products].sort((a, b) => {
      const aBest = a.tags?.includes('Best-seller') ? 1 : 0;
      const bBest = b.tags?.includes('Best-seller') ? 1 : 0;
      if (bBest !== aBest) return bBest - aBest;
      const aScore = (Number(a.reviewsCount) || 0) * 2 + (Number(a.rating) || 0) * 10;
      const bScore = (Number(b.reviewsCount) || 0) * 2 + (Number(b.rating) || 0) * 10;
      return bScore - aScore;
    });
    return sorted.slice(0, 10);
  }, [products]);

  const scrollToCatalogWithCategory = (categoryName?: string) => {
    if (categoryName) {
      const matched = activeCategories.find(
        c => c.trim().toLowerCase() === categoryName.trim().toLowerCase()
      );
      setSelectedCategory(matched || 'Tous');
    } else {
      setSelectedCategory('Tous');
    }
    setSelectedSubcategory('Toutes');
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, dir: 'left' | 'right') => {
    if (!ref.current) return;
    const distance = dir === 'left' ? -320 : 320;
    ref.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8 sm:space-y-10 pt-7 sm:pt-9">
      {/* 1. Visual Category Cards Strip (existing categories preserved 100%) */}
      <section aria-label="Nos catégories" className="relative">
        <div className="relative group/catstrip">
          <button
            type="button"
            onClick={() => scrollContainer(categoryScrollRef, 'left')}
            aria-label="Catégories précédentes"
            className="hidden lg:flex items-center justify-center w-9 h-9 rounded-full bg-white/95 border border-slate-200 text-[#0B3568] shadow-md hover:bg-[#0B3568] hover:text-white transition-colors absolute -left-3.5 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover/catstrip:opacity-100 focus:opacity-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={categoryScrollRef}
            className="flex items-stretch gap-3 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categoryCards.map(cat => {
              const IconComp = getCategoryFallbackIcon(cat.name);
              const isSelected = selectedCategory.trim().toLowerCase() === cat.name.trim().toLowerCase();
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => scrollToCatalogWithCategory(cat.name)}
                  className={`group snap-start shrink-0 w-[138px] sm:w-[148px] flex flex-col justify-between rounded-2xl p-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md border ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#DCEEFD] to-[#C8E4FB] border-[#1677CE] shadow-sm'
                      : 'bg-gradient-to-b from-[#EBF5FE] via-[#F4FAFF] to-[#DFEFFC] border-[#CFE6FA] hover:border-[#8BC4F2]'
                  }`}
                >
                  <div className="w-full aspect-[4/3] rounded-xl bg-white/90 overflow-hidden flex items-center justify-center p-2 mb-2.5 shadow-2xs">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#E6F3FD] text-[#1677CE] flex items-center justify-center">
                        <IconComp className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-1 px-0.5 min-h-[2rem]">
                    <span className="text-[11.5px] sm:text-xs font-bold text-[#0A2A5E] leading-tight line-clamp-2 group-hover:text-[#1677CE] transition-colors">
                      {cat.name}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#1677CE] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollContainer(categoryScrollRef, 'right')}
            aria-label="Catégories suivantes"
            className="hidden lg:flex items-center justify-center w-9 h-9 rounded-full bg-white/95 border border-slate-200 text-[#0B3568] shadow-md hover:bg-[#0B3568] hover:text-white transition-colors absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover/catstrip:opacity-100 focus:opacity-100"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 2. Dual Promotional Spotlight Banners */}
      <section aria-label="Sélections mises en avant" className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Left Banner: Beauté & Soins (Deep Aquatic Royal Blue) */}
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0A4EA3] via-[#1369C7] to-[#2790E0] min-h-[210px] sm:min-h-[230px] flex items-center shadow-sm">
          <img
            src={promoBeautyImg}
            alt="Sélection dermo-cosmétique et soins du visage Myrlan"
            width={800}
            height={450}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#094898] via-[#0E5BB8]/88 sm:via-[#0E5BB8]/72 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 sm:p-8 max-w-[70%] sm:max-w-[60%] space-y-3">
            <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium text-sky-100">
              <span>Prenez soin de votre peau</span>
              <span className="hidden sm:inline-block w-8 h-px bg-sky-200/60" aria-hidden="true" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-tight [text-wrap:balance]">
              Découvrez notre sélection Beauté &amp; Soins
            </h2>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => scrollToCatalogWithCategory('Soins du visage')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-sky-50 text-[#0B3568] text-xs sm:text-sm font-bold rounded-full shadow-sm transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <span>Voir la gamme</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Banner: Compléments alimentaires (Luminous Pale Sky Blue) */}
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#D5ECFC] via-[#E5F4FE] to-[#C8E6FA] border border-[#C3E2FA] min-h-[210px] sm:min-h-[230px] flex items-center shadow-sm">
          <img
            src={promoSupplementsImg}
            alt="Compléments alimentaires et vitalité Myrlan"
            width={800}
            height={450}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#D9EFFD] via-[#E3F3FE]/90 sm:via-[#E3F3FE]/75 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 sm:p-8 max-w-[70%] sm:max-w-[60%] space-y-3">
            <div className="text-xs sm:text-sm font-semibold text-[#165D9E]">
              Boostez votre santé
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0A2A5E] leading-tight [text-wrap:balance]">
              Compléments alimentaires pour tous vos besoins
            </h2>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => scrollToCatalogWithCategory('Compléments alimentaires')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] text-white text-xs sm:text-sm font-bold rounded-full shadow-md shadow-blue-900/20 transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <span>Découvrir</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Nos meilleures ventes Horizontal Carousel */}
      {bestSellers.length > 0 && (
        <section aria-label="Nos meilleures ventes" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0A2A5E] tracking-tight">
              Nos meilleures ventes
            </h2>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Tous');
                setSelectedSubcategory('Toutes');
                setSelectedTag('Best-seller');
                setTimeout(() => {
                  document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 60);
              }}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1677CE] hover:text-[#0B3568] transition-colors whitespace-nowrap"
            >
              <span>Voir toutes les meilleures ventes</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => scrollContainer(bestSellersScrollRef, 'left')}
              aria-label="Produits précédents"
              className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-slate-200 text-[#0B3568] shadow-md hover:bg-[#0B3568] hover:text-white transition-colors absolute -left-4 top-1/2 -translate-y-1/2 z-10"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div
              ref={bestSellersScrollRef}
              className="flex items-stretch gap-4 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {bestSellers.map(product => {
                const defaultVar = getDefaultVariant(product);
                const price = getEffectiveProductPrice(product, defaultVar);
                const image = getEffectiveProductImage(product, defaultVar);
                const stock = getEffectiveProductStock(product, defaultVar);
                const isWishlisted = wishlist.includes(product.id);
                const ratingVal = Math.max(0, Math.min(5, Math.round(Number(product.rating) || 5)));

                return (
                  <div
                    key={product.id}
                    className="group snap-start shrink-0 w-[192px] sm:w-[208px] bg-white rounded-2xl border border-slate-200/85 p-3.5 flex flex-col justify-between hover:shadow-md hover:border-sky-200 hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <div>
                      <div className="relative aspect-square bg-white rounded-xl overflow-hidden mb-3 flex items-center justify-center p-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(product.id);
                          }}
                          aria-label={isWishlisted ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                          className={`absolute top-1 right-1 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            isWishlisted
                              ? 'bg-rose-50 text-rose-500'
                              : 'bg-white/90 text-slate-400 hover:text-rose-500 hover:bg-rose-50/70'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedProductForDetail(product)}
                          className="w-full h-full flex items-center justify-center focus:outline-none"
                        >
                          <img
                            src={image}
                            alt={product.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedProductForDetail(product)}
                        className="text-left w-full focus:outline-none"
                      >
                        <h3 className="text-[13px] font-bold text-[#0A2A5E] leading-snug line-clamp-2 min-h-[2.3rem] group-hover:text-[#1677CE] transition-colors">
                          {product.name}
                        </h3>
                      </button>
                    </div>

                    <div className="pt-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 tabular-nums">
                          <span className="text-base font-extrabold text-[#0A2A5E]">
                            {price.toFixed(2).replace('.', ',')} €
                          </span>
                          {product.oldPrice && product.oldPrice > price && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {product.oldPrice.toFixed(2).replace('.', ',')} €
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={stock <= 0}
                          onClick={() => addToCart(product, 1, defaultVar)}
                          aria-label={`Ajouter ${product.name} au panier`}
                          title={stock > 0 ? 'Ajouter au panier' : 'Rupture de stock'}
                          className="w-8 h-8 rounded-full bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] text-white disabled:opacity-40 flex items-center justify-center shadow-xs transition-all shrink-0"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                        <div className="flex items-center gap-0.5 text-amber-400" aria-label={`Note ${product.rating || 5} sur 5`}>
                          {[1, 2, 3, 4, 5].map(starIdx => (
                            <Star
                              key={starIdx}
                              className={`w-3 h-3 ${starIdx <= ratingVal ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                            />
                          ))}
                        </div>
                        <span>({product.reviewsCount || 0})</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollContainer(bestSellersScrollRef, 'right')}
              aria-label="Produits suivants"
              className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-slate-200 text-[#0B3568] shadow-md hover:bg-[#0B3568] hover:text-white transition-colors absolute -right-4 top-1/2 -translate-y-1/2 z-10"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export const HomeBottomReassuranceBar: React.FC = () => {
  const { setIsChatOpen } = useShop();

  return (
    <section aria-label="Nos garanties" className="my-8 sm:my-10">
      <div className="bg-[#EDF5FD] border border-[#D4E7FA] rounded-2xl px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-4 lg:gap-0 lg:divide-x divide-[#CBE1F8]">
          <div className="flex items-center justify-start sm:justify-center gap-3.5 px-2 lg:px-5">
            <ShieldCheck className="w-7 h-7 text-[#0B3568] shrink-0 stroke-[1.75]" />
            <div className="leading-snug">
              <div className="text-xs sm:text-sm font-bold text-[#0A2A5E]">Achats sécurisés</div>
              <div className="text-xs text-slate-600">cryptage SSL</div>
            </div>
          </div>

          <div className="flex items-center justify-start sm:justify-center gap-3.5 px-2 lg:px-5">
            <RefreshCw className="w-7 h-7 text-[#0B3568] shrink-0 stroke-[1.75]" />
            <div className="leading-snug">
              <div className="text-xs sm:text-sm font-bold text-[#0A2A5E]">Satisfait ou remboursé</div>
              <div className="text-xs text-slate-600">sous 14 jours</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className="flex items-center justify-start sm:justify-center gap-3.5 px-2 lg:px-5 text-left hover:opacity-80 transition-opacity"
          >
            <Headphones className="w-7 h-7 text-[#0B3568] shrink-0 stroke-[1.75]" />
            <div className="leading-snug">
              <div className="text-xs sm:text-sm font-bold text-[#0A2A5E]">Une équipe à votre écoute</div>
              <div className="text-xs text-slate-600">conseils parapharmacie</div>
            </div>
          </button>

          <div className="flex items-center justify-start sm:justify-center gap-3.5 px-2 lg:px-5">
            <Leaf className="w-7 h-7 text-[#0B3568] shrink-0 stroke-[1.75]" />
            <div className="leading-snug">
              <div className="text-xs sm:text-sm font-bold text-[#0A2A5E]">Des produits sélectionnés</div>
              <div className="text-xs text-slate-600">par nos experts</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
