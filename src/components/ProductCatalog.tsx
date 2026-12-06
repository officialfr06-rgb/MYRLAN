import React, { useEffect, useState } from 'react';
import {
  Star, ShoppingBag, Heart, Eye, Filter, CheckCircle,
  AlertTriangle, Sparkles, ArrowUpDown, X, Scale, ChevronDown, ChevronUp
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { CATEGORIES } from '../data/mockProducts';
import {
  getDefaultVariant,
  getEffectiveProductImage,
  getEffectiveProductPrice,
  getEffectiveProductStock,
  getVariantAttributes
} from '../utils/productVariants';

export const ProductCatalog: React.FC = () => {
  const {
    products,
    searchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedSubcategory,
    setSelectedSubcategory,
    catalogCategories,
    selectedTag,
    setSelectedTag,
    selectedBrand,
    setSelectedBrand,
    addToCart,
    wishlist,
    toggleWishlist,
    compareList,
    toggleCompare,
    setSelectedProductForDetail
  } = useShop();

  const PRODUCTS_PER_PAGE = 12;
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'price-asc' | 'price-desc' | 'rating'>('newest');
  const [selectedCardVariants, setSelectedCardVariants] = useState<Record<string, string>>({});
  const [visibleCount, setVisibleCount] = useState<number>(PRODUCTS_PER_PAGE);

  useEffect(() => {
    setVisibleCount(PRODUCTS_PER_PAGE);
  }, [searchQuery, selectedCategory, selectedSubcategory, selectedTag, selectedBrand, sortBy]);

  const tagsList = ['Tous', 'Bio', 'Vegan', 'Sans Paraben', 'Promo', 'Best-seller'];

  const dynamicCategories = React.useMemo(() => {
    const activeNames = catalogCategories.filter(c => c.active).map(c => c.name);
    const base = activeNames.length > 0 ? activeNames : CATEGORIES.filter(c => c !== 'Tous');
    return ['Tous', ...base];
  }, [catalogCategories]);

  const activeSubcategories = React.useMemo(() => {
    if (selectedCategory === 'Tous') return [];
    const cat = catalogCategories.find(
      c => c.name.trim().toLowerCase() === selectedCategory.trim().toLowerCase()
    );
    if (!cat) return [];
    return (cat.subcategories || []).filter(s => s.active);
  }, [catalogCategories, selectedCategory]);

  // Filter products
  const filteredProducts = products.filter(product => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = q === '' ||
      product.name.toLowerCase().includes(q) ||
      product.brand.toLowerCase().includes(q) ||
      product.description.toLowerCase().includes(q) ||
      String(product.ean || '').toLowerCase().includes(q) ||
      (Array.isArray(product.variants) &&
        product.variants.some(
          v =>
            String(v.ean || '').toLowerCase().includes(q) ||
            String(v.sku || '').toLowerCase().includes(q)
        ));

    const matchesCategory =
      selectedCategory === 'Tous' ||
      String(product.category || '').trim().toLowerCase() === selectedCategory.trim().toLowerCase();

    const matchesSubcategory =
      selectedSubcategory === 'Toutes' ||
      String(product.subcategory || '').trim().toLowerCase() === selectedSubcategory.trim().toLowerCase();

    const matchesTag = selectedTag === 'Tous' || product.tags.includes(selectedTag as any);

    const matchesBrand = selectedBrand === 'Toutes' || product.brand === selectedBrand;

    return matchesSearch && matchesCategory && matchesSubcategory && matchesTag && matchesBrand;
  });

  // Sort products ('newest' preserves server array order where newly added products are unshifted to index 0)
  const sortedProducts = sortBy === 'newest'
    ? filteredProducts
    : [...filteredProducts].sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        return b.reviewsCount - a.reviewsCount;
      });

  const visibleProducts = sortedProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, sortedProducts.length - visibleProducts.length);
  const nextIncrement = Math.min(PRODUCTS_PER_PAGE, remainingCount);
  const progressPct = sortedProducts.length > 0
    ? Math.min(100, Math.round((visibleProducts.length / sortedProducts.length) * 100))
    : 100;

  return (
    <section id="catalog-section" className="py-10 sm:py-12">

      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 sm:mb-8 gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#1677CE]">
            Catalogue Officiel · Stocks en temps réel
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2A5E] tracking-tight mt-1">
            Nos Produits &amp; Soins de Parapharmacie
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Sélection rigoureuse par nos experts en parapharmacie
          </p>
        </div>

        {/* Sorting selector */}
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-xs font-semibold text-gray-500 flex items-center gap-1 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5" /> Trier par :
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full sm:w-auto px-3 sm:px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <option value="newest">Nouveautés</option>
            <option value="popular">Popularité &amp; Avis</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
            <option value="rating">Meilleures notes</option>
          </select>
        </div>
      </div>

      {/* Categories Horizontal Filter */}
      <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-3 scrollbar-none mb-2">
        {dynamicCategories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shadow-xs ${
              selectedCategory === cat
                ? 'bg-blue-700 text-white shadow-blue-700/20'
                : 'bg-white hover:bg-gray-100 text-gray-700 border border-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Subcategories Horizontal Filter (when active category has subcategories) */}
      {activeSubcategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-3 scrollbar-none mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800 shrink-0">
            Sous-catégories :
          </span>
          <button
            onClick={() => setSelectedSubcategory('Toutes')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedSubcategory === 'Toutes'
                ? 'bg-blue-100 text-blue-900 border border-blue-300'
                : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200'
            }`}
          >
            Toutes
          </button>
          {activeSubcategories.map(sub => (
            <button
              key={sub.id}
              onClick={() => setSelectedSubcategory(sub.name)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedSubcategory === sub.name
                  ? 'bg-blue-100 text-blue-900 border border-blue-300'
                  : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200'
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* Tags & Active Brand Filter */}
      <div className="flex flex-wrap items-center gap-2 pb-6 text-xs">
        <span className="text-gray-400 font-semibold flex items-center gap-1 shrink-0">
          <Filter className="w-3.5 h-3.5" /> Filtres :
        </span>
        {tagsList.map(tag => (
          <button
            key={tag}
            onClick={() => setSelectedTag(tag)}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              selectedTag === tag
                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-200'
            }`}
          >
            {tag}
          </button>
        ))}
        {selectedBrand !== 'Toutes' && (
          <button
            onClick={() => setSelectedBrand('Toutes')}
            className="px-3 py-1.5 rounded-lg font-bold bg-blue-900 text-white inline-flex items-center gap-1.5"
          >
            <span>Marque : {selectedBrand}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Products Grid */}
      {sortedProducts.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-3xl border border-gray-200">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-gray-800">Aucun produit trouvé</h3>
          <p className="text-sm text-gray-500 mt-1">Essayez de modifier vos critères de recherche ou réinitialisez les filtres.</p>
          <button
            onClick={() => { setSelectedCategory('Tous'); setSelectedSubcategory('Toutes'); setSelectedTag('Tous'); setSelectedBrand('Toutes'); }}
            className="mt-4 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-md hover:bg-blue-700 transition-colors"
          >
            Voir tous les produits
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {visibleProducts.map(product => {
            const isWishlisted = wishlist.includes(product.id);
            const isCompared = compareList.includes(product.id);
            const cardVariants = Array.isArray(product.variants) ? product.variants : [];
            const chosenVariantId = selectedCardVariants[product.id];
            const activeVariant =
              cardVariants.find(v => v.id === chosenVariantId) || getDefaultVariant(product);
            const cardImage = getEffectiveProductImage(product, activeVariant);
            const cardPrice = getEffectiveProductPrice(product, activeVariant);
            const cardStock = getEffectiveProductStock(product, activeVariant);
            const cardAttrs = getVariantAttributes(product, activeVariant);
            return (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group overflow-hidden"
              >
                <div>
                  {/* Product Image & Badges */}
                  <div
                    onClick={() => setSelectedProductForDetail(product)}
                    className="relative aspect-square overflow-hidden bg-white p-3 cursor-pointer flex items-center justify-center"
                  >
                    <img
                      src={cardImage}
                      alt={product.imageAlt || product.name}
                      width={400}
                      height={400}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Single subtle tag */}
                    {product.tags.length > 0 && (
                      <div className="absolute top-3 left-3">
                        <span className="px-2.5 py-1 bg-white/95 backdrop-blur-xs text-blue-900 text-[10px] font-bold rounded-md shadow-xs border border-blue-100">
                          {product.tags[0]}
                        </span>
                      </div>
                    )}

                    {/* Wishlist button */}
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
                      className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md shadow-md transition-all ${
                        isWishlisted ? 'bg-rose-500 text-white' : 'bg-white/80 text-gray-600 hover:bg-white'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                    </button>

                    {/* View details button */}
                    <div className="absolute inset-x-0 bottom-3 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => { e.stopPropagation(); setSelectedProductForDetail(product); }}
                        className="px-4 py-2 bg-white/95 backdrop-blur-md text-blue-900 font-bold text-xs rounded-xl shadow-lg hover:bg-blue-700 hover:text-white transition-colors flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Voir la fiche produit</span>
                      </button>
                    </div>
                  </div>

                  {/* Product Details */}
                  <div className="p-5 space-y-2">
                    <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{product.brand}</div>
                    <h3
                      onClick={() => setSelectedProductForDetail(product)}
                      className="font-bold text-gray-900 text-sm line-clamp-2 hover:text-blue-700 cursor-pointer transition-colors"
                    >
                      {product.name}
                    </h3>

                    <div className="flex items-center gap-2 tabular-nums">
                      <div className="flex items-center text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span className="ml-1 text-xs font-bold text-gray-800">{product.rating}</span>
                      </div>
                      <span className="text-[11px] text-gray-400">({product.reviewsCount})</span>
                    </div>

                    {/* Variété / Modèle / Couleur (et pastilles maquillage cliquables) */}
                    <div className="pt-1 space-y-1.5">
                      <div className="text-[11px] text-slate-600 flex items-center gap-1.5 min-w-0">
                        {cardAttrs.colorHex && (
                          <span
                            className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: cardAttrs.colorHex }}
                            title={cardAttrs.colorName}
                          />
                        )}
                        <span className="truncate">
                          {[cardAttrs.variety, cardAttrs.model, cardAttrs.colorName].filter(Boolean).join(' · ')}
                        </span>
                      </div>

                      {cardVariants.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {cardVariants.slice(0, 6).map(v => {
                            const selected = activeVariant?.id === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => setSelectedCardVariants(prev => ({ ...prev, [product.id]: v.id }))}
                                title={`${v.colorName || v.variety || v.model}${v.variety ? ` (${v.variety})` : ''}`}
                                className={`w-5 h-5 rounded-full border transition-all shrink-0 ${
                                  selected
                                    ? 'border-blue-700 ring-2 ring-blue-300 scale-110'
                                    : 'border-slate-300 hover:scale-105'
                                }`}
                                style={{ backgroundColor: v.colorHex || '#E2E8F0' }}
                              />
                            );
                          })}
                          {cardVariants.length > 6 && (
                            <span className="text-[10px] font-bold text-slate-500">+{cardVariants.length - 6}</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Stock status indicator */}
                    <div className="pt-1">
                      {cardStock > 5 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                          <CheckCircle className="w-3 h-3" /> En stock ({cardStock})
                        </span>
                      ) : cardStock > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                          <AlertTriangle className="w-3 h-3" /> Plus que {cardStock} !
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">
                          Rupture
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Price, Compare and Add to Cart */}
                <div className="p-5 pt-0 flex items-center justify-between gap-2 border-t border-gray-50 mt-2 tabular-nums">
                  <div>
                    <div className="text-lg font-black text-blue-800">{cardPrice.toFixed(2)} €</div>
                    {product.oldPrice && (
                      <div className="text-xs text-gray-400 line-through">{product.oldPrice.toFixed(2)} €</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      aria-pressed={isCompared}
                      aria-label={isCompared ? `Retirer ${product.name} du comparateur` : `Comparer ${product.name}`}
                      title={isCompared ? 'Retirer du comparateur' : 'Comparer ce produit'}
                      className={`p-2.5 rounded-xl border font-semibold transition-all flex items-center gap-1 text-xs ${
                        isCompared
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-blue-700'
                      }`}
                    >
                      <Scale className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => addToCart(product, 1, activeVariant)}
                      disabled={cardStock <= 0}
                      className={`p-3 rounded-xl font-bold transition-all shadow-md flex items-center gap-1.5 ${
                        cardStock > 0
                          ? 'bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] text-white shadow-blue-900/20 hover:scale-105'
                          : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                      }`}
                      title="Ajouter au panier"
                      aria-label={`Ajouter ${product.name} au panier`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Load More / Show All Pagination */}
      {sortedProducts.length > PRODUCTS_PER_PAGE && (
        <div className="mt-10 flex flex-col items-center gap-4">
          <div className="w-full max-w-xs space-y-2 text-center">
            <p className="text-xs font-semibold text-slate-600 tabular-nums">
              Affichage de <span className="text-[#0A2A5E] font-bold">{visibleProducts.length}</span> sur{' '}
              <span className="text-[#0A2A5E] font-bold">{sortedProducts.length}</span> produits
            </p>
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {remainingCount > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setVisibleCount(prev => Math.min(sortedProducts.length, prev + PRODUCTS_PER_PAGE))}
                  className="px-6 py-3 rounded-full text-sm font-bold text-white bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] shadow-md shadow-blue-900/20 inline-flex items-center gap-2 transition-all"
                >
                  <span>Afficher plus de produits (+{nextIncrement})</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {remainingCount > PRODUCTS_PER_PAGE && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(sortedProducts.length)}
                    className="px-5 py-3 rounded-full text-sm font-bold text-[#0A2A5E] bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 shadow-xs transition-all"
                  >
                    Tout afficher ({sortedProducts.length})
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setVisibleCount(PRODUCTS_PER_PAGE);
                  document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-5 py-2.5 rounded-full text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 inline-flex items-center gap-1.5 transition-all"
              >
                <ChevronUp className="w-4 h-4" />
                <span>Réduire l’affichage</span>
              </button>
            )}
          </div>
        </div>
      )}

    </section>
  );
};
