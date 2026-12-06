import React from 'react';
import {
  ShoppingBag, Heart, Sparkles, MessageCircle,
  Package, ShieldCheck, Search, User, Settings, Store, Menu, X, ChevronDown,
  Truck, Headphones, Mail, MapPin, Phone
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { useBodyScrollLock } from '../utils/scrollLock';
import { MenuItemConfig, MenuSubItemConfig } from '../types';

export const Navbar: React.FC = () => {
  const {
    cart,
    wishlist,
    searchQuery,
    setSearchQuery,
    setIsCartOpen,
    setIsAiAdvisorOpen,
    setIsChatOpen,
    setIsWishlistOpen,
    setIsAccountOpen,
    isAdminMode,
    setIsAdminMode,
    currentUser,
    currentPath,
    currentSearch,
    navigate,
    menuItems,
    catalogCategories,
    setSelectedCategory,
    setSelectedSubcategory
  } = useShop();

  const [openDropdownId, setOpenDropdownId] = React.useState<string | null>(null);
  const [hoveredDropdownCategory, setHoveredDropdownCategory] = React.useState<string | null>(null);
  const [expandedMobileMenuIds, setExpandedMobileMenuIds] = React.useState<Record<string, boolean>>({});
  const [expandedMobileSubCats, setExpandedMobileSubCats] = React.useState<Record<string, boolean>>({});

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  useBodyScrollLock(mobileMenuOpen);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const visibleMenuItems = React.useMemo(
    () => (menuItems || []).filter(item => item.active),
    [menuItems]
  );

  const getSubcategoriesForCategory = React.useCallback(
    (categoryName?: string) => {
      if (!categoryName) return [];
      const cat = (catalogCategories || []).find(c => c.active && c.name === categoryName);
      return (cat?.subcategories || []).filter(s => s.active);
    },
    [catalogCategories]
  );

  const handleMenuNavigation = (link: Pick<MenuItemConfig | MenuSubItemConfig, 'path' | 'categoryFilter' | 'subcategoryFilter'>) => {
    setOpenDropdownId(null);
    setHoveredDropdownCategory(null);
    setMobileMenuOpen(false);
    if (link.categoryFilter) {
      navigate(link.path || '/');
      setSelectedCategory(link.categoryFilter);
      if (link.subcategoryFilter) {
        setSelectedSubcategory(link.subcategoryFilter);
      } else {
        setSelectedSubcategory('Toutes');
      }
      setTimeout(() => {
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 90);
      return;
    }
    if (link.path === '/') {
      setSelectedCategory('Tous');
      setSelectedSubcategory('Toutes');
    }
    navigate(link.path);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val && currentPath !== '/') {
      navigate('/');
    }
  };

  return (
    <>
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs print:hidden">
      {/* Slim Blue Gradient Utility Strip (Desktop) */}
      <div className="hidden md:block bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] text-white/95 text-[11px] font-medium">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <a
              href="tel:+33950316417"
              className="inline-flex items-center gap-1.5 hover:text-sky-100 transition-colors whitespace-nowrap font-semibold tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span>09 50 31 64 17</span>
            </a>
            <span className="h-3 w-px bg-white/25" aria-hidden="true" />
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="hidden lg:inline-flex items-center gap-1.5 hover:text-sky-100 transition-colors whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span>Draguignan · Click &amp; Collect</span>
            </button>
            <span className="hidden lg:inline-block h-3 w-px bg-white/25" aria-hidden="true" />
            <a
              href="mailto:myrlan@myrlan.com"
              className="inline-flex items-center gap-1.5 hover:text-sky-100 transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span>myrlan@myrlan.com</span>
            </a>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Truck className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span>Livraison rapide</span>
            </span>
            <span className="h-3 w-px bg-white/25" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span>Paiement 100% sécurisé</span>
            </span>
            <span className="h-3 w-px bg-white/25" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setIsChatOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-sky-100 transition-colors whitespace-nowrap"
            >
              <Headphones className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span>Service client à votre écoute</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-[72px] gap-3 sm:gap-6">

          {/* Logo (Myrlan exact logo preserved) */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 text-left group focus:outline-none min-w-0"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl overflow-hidden shadow-md shadow-blue-500/20 ring-1 ring-blue-700/15 group-hover:scale-105 transition-transform shrink-0 bg-blue-700">
                <img
                  src="/logo-myrlan.jpg"
                  alt="Logo Myrlan Parapharmacie"
                  width={40}
                  height={40}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <span className="text-lg sm:text-xl font-black tracking-tight bg-gradient-to-r from-blue-800 to-sky-700 bg-clip-text text-transparent block truncate">
                  Myr<span className="text-blue-600">lan</span>
                </span>
                <span className="hidden sm:block text-[10px] uppercase tracking-widest text-blue-800 font-semibold truncate">
                  Santé &amp; Beauté Expert
                </span>
              </div>
            </button>
          </div>

          {/* Search Bar (Pill with deep navy search button) */}
          <div className="flex-1 max-w-xl hidden md:block">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (currentPath !== '/') navigate('/');
                setTimeout(() => {
                  document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 60);
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                placeholder="Rechercher un produit, une marque..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-5 pr-24 py-2.5 bg-[#F3F6FA] border border-slate-200/90 rounded-full text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1677CE]/25 focus:border-[#1677CE] focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-14 px-2 text-xs text-slate-400 hover:text-slate-600"
                >
                  Effacer
                </button>
              )}
              <button
                type="submit"
                aria-label="Rechercher"
                className="absolute right-0 inset-y-0 px-4 bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] text-white rounded-r-full flex items-center justify-center transition-all"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              onClick={() => setIsAiAdvisorOpen(true)}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EDF5FD] hover:bg-[#DDECFB] text-[#0B3568] text-xs font-semibold rounded-full transition-colors whitespace-nowrap"
              title="Conseiller Beauté & Santé IA"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1677CE]" />
              <span>Routine IA</span>
            </button>

            <button
              onClick={() => setIsWishlistOpen(true)}
              className="hidden lg:inline-flex p-2 text-slate-600 hover:text-[#0B3568] hover:bg-slate-100 rounded-full transition-colors relative"
              title="Mes Favoris"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-rose-500 text-white font-bold px-1.5 rounded-full text-[10px] tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              onClick={() => navigate('/commandes')}
              className="hidden lg:inline-flex p-2 text-slate-600 hover:text-[#0B3568] hover:bg-slate-100 rounded-full transition-colors"
              title="Mes Commandes"
            >
              <Package className="w-5 h-5" />
            </button>

            <button
              onClick={() => currentUser ? navigate('/compte') : setIsAccountOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-slate-700 hover:text-[#0B3568] hover:bg-slate-50 rounded-full transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap"
              title={currentUser ? 'Mon compte' : 'Se connecter'}
            >
              <User className="w-5 h-5 text-[#0B3568]" />
              <span className="hidden sm:inline">{currentUser ? 'Mon compte' : 'Mon compte'}</span>
            </button>

            <span className="hidden sm:block h-5 w-px bg-slate-200" aria-hidden="true" />

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 text-[#0B3568] hover:bg-[#EDF5FD] rounded-full font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap"
              title="Mon Panier"
            >
              <span className="relative inline-flex">
                <ShoppingBag className="w-5 h-5 text-[#0B3568]" />
                <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 bg-[#1677CE] text-white font-bold rounded-full text-[10px] flex items-center justify-center tabular-nums shadow-xs">
                  {totalCartItems}
                </span>
              </span>
              <span className="hidden sm:inline">Panier</span>
            </button>

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setIsAdminMode(!isAdminMode)}
                className={`hidden md:inline-flex p-2 rounded-full border transition-all ${
                  isAdminMode
                    ? 'bg-[#0B3568] text-white border-[#0B3568]'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
                title={isAdminMode ? 'Retourner à la boutique' : 'Accéder au tableau de bord Admin'}
              >
                {isAdminMode ? <Store className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Desktop Sub-navigation bar (exact existing menuItems & dropdown subcategories preserved) */}
        <nav className="hidden md:flex items-center justify-between gap-2 py-2.5 border-t border-slate-100">
          <div className="w-full flex flex-wrap items-center gap-1 lg:gap-2">
          {visibleMenuItems.map((link, idx) => {
            const activeChildren = (link.children || []).filter(c => c.active);
            const active =
              (currentPath + (currentSearch || '')) === link.path ||
              (!link.path.includes('?') && currentPath === link.path && !currentSearch);
            const isOpen = openDropdownId === link.id;
            const hoveredSubs = isOpen && hoveredDropdownCategory
              ? getSubcategoriesForCategory(hoveredDropdownCategory)
              : [];
            const isPrimaryCatalogBtn = idx === 0 && activeChildren.length > 0;
            const isPromotionsBtn = link.path === '/promotions';

            return (
              <div
                key={link.id}
                className={`relative flex items-center ${isPromotionsBtn ? 'ml-auto' : ''}`}
                onMouseEnter={() => {
                  if (activeChildren.length > 0) {
                    setOpenDropdownId(link.id);
                    const firstCat = activeChildren.find(c => c.categoryFilter && !c.subcategoryFilter)?.categoryFilter || null;
                    setHoveredDropdownCategory(firstCat);
                  }
                }}
                onMouseLeave={() => {
                  if (activeChildren.length > 0) {
                    setOpenDropdownId(null);
                    setHoveredDropdownCategory(null);
                  }
                }}
              >
                {idx > 0 && !isPromotionsBtn && (
                  <span className="hidden lg:inline-block h-3.5 w-px bg-slate-200 mr-2" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => handleMenuNavigation(link)}
                  className={
                    isPrimaryCatalogBtn
                      ? 'px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all inline-flex items-center gap-2 bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] text-white shadow-sm'
                      : isPromotionsBtn
                        ? 'px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all inline-flex items-center gap-1.5 bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] text-white shadow-sm'
                        : `px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1 ${
                            active
                              ? 'text-[#1677CE] bg-[#EDF5FD]'
                              : 'text-[#0F2A4D] hover:text-[#1677CE] hover:bg-slate-50'
                          }`
                  }
                >
                  {isPrimaryCatalogBtn && <Menu className="w-3.5 h-3.5 shrink-0" />}
                  <span>{link.label}</span>
                  {activeChildren.length > 0 && (
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  )}
                </button>

                {activeChildren.length > 0 && isOpen && (
                  <div className="absolute left-0 top-full pt-1 z-50">
                    <div className="bg-white rounded-2xl border border-blue-100 shadow-xl flex overflow-hidden">
                      <div className="min-w-[250px] py-2 px-1.5 space-y-0.5 max-h-[70vh] overflow-y-auto">
                        {activeChildren.map(child => {
                          const childSubs = !child.subcategoryFilter ? getSubcategoriesForCategory(child.categoryFilter) : [];
                          const isHoveredCat = child.categoryFilter && hoveredDropdownCategory === child.categoryFilter;
                          return (
                            <button
                              key={child.id}
                              type="button"
                              onMouseEnter={() => {
                                if (child.categoryFilter && !child.subcategoryFilter) {
                                  setHoveredDropdownCategory(child.categoryFilter);
                                }
                              }}
                              onClick={() => handleMenuNavigation(child)}
                              className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors flex items-center justify-between gap-2 ${
                                child.subcategoryFilter
                                  ? 'text-slate-600 hover:bg-blue-50 hover:text-blue-800 pl-5 font-medium'
                                  : isHoveredCat
                                    ? 'bg-blue-50 text-blue-800 font-bold'
                                    : 'text-slate-800 hover:bg-blue-50 hover:text-blue-800 font-bold'
                              }`}
                            >
                              <span className="truncate">{child.label}</span>
                              {childSubs.length > 0 && (
                                <span className="text-[10px] text-blue-500 font-semibold shrink-0">›</span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {hoveredSubs.length > 0 && hoveredDropdownCategory && (
                        <div className="w-[290px] border-l border-blue-50 bg-slate-50/70 py-2.5 px-2.5 max-h-[70vh] overflow-y-auto space-y-1">
                          <div className="px-2 pb-1.5 border-b border-blue-100/70 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-black uppercase tracking-wider text-blue-900 truncate">
                              {hoveredDropdownCategory}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleMenuNavigation({
                                  path: `/?categorie=${encodeURIComponent(hoveredDropdownCategory)}`,
                                  categoryFilter: hoveredDropdownCategory
                                })
                              }
                              className="text-[10px] font-bold text-blue-600 hover:underline shrink-0"
                            >
                              Tout voir
                            </button>
                          </div>
                          {hoveredSubs.map(sub => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() =>
                                handleMenuNavigation({
                                  path: `/?categorie=${encodeURIComponent(hoveredDropdownCategory)}&sous_categorie=${encodeURIComponent(sub.name)}`,
                                  categoryFilter: hoveredDropdownCategory,
                                  subcategoryFilter: sub.name
                                })
                              }
                              className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-white hover:text-blue-800 hover:shadow-2xs transition-all block truncate"
                            >
                              {sub.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </nav>

        {/* Mobile Search & Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-100 space-y-3 max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-contain animate-in slide-in-from-top-2">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Rechercher un produit..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-full text-sm text-gray-800"
              />
            </div>
            <div className="space-y-1.5">
              {visibleMenuItems.map(link => {
                const activeChildren = (link.children || []).filter(c => c.active);
                const isExpanded = Boolean(expandedMobileMenuIds[link.id]);
                return (
                  <div key={link.id} className="rounded-xl bg-gray-50 overflow-hidden">
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => handleMenuNavigation(link)}
                        className={`flex-1 px-3 py-2.5 text-xs font-bold text-left ${
                          currentPath === link.path ? 'bg-blue-50 text-blue-800' : 'text-gray-700'
                        }`}
                      >
                        {link.label}
                      </button>
                      {activeChildren.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedMobileMenuIds(prev => ({ ...prev, [link.id]: !prev[link.id] }))
                          }
                          className="px-3 py-2.5 text-gray-500 hover:text-blue-700 border-l border-gray-200/70"
                          aria-label={`Sous-menus de ${link.label}`}
                        >
                          <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>
                      )}
                    </div>
                    {activeChildren.length > 0 && isExpanded && (
                      <div className="bg-white border-t border-gray-100 px-3 py-2 space-y-1">
                        {activeChildren.map(child => {
                          const childSubs = !child.subcategoryFilter ? getSubcategoriesForCategory(child.categoryFilter) : [];
                          const isSubExpanded = Boolean(expandedMobileSubCats[child.id]);
                          return (
                            <div key={child.id} className="rounded-lg overflow-hidden">
                              <div className="flex items-center">
                                <button
                                  type="button"
                                  onClick={() => handleMenuNavigation(child)}
                                  className="flex-1 text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-800"
                                >
                                  {child.label}
                                </button>
                                {childSubs.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedMobileSubCats(prev => ({ ...prev, [child.id]: !prev[child.id] }))
                                    }
                                    className="px-2 py-1 text-slate-400 hover:text-blue-700"
                                    aria-label={`Sous-catégories de ${child.label}`}
                                  >
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isSubExpanded ? 'rotate-180' : ''}`} />
                                  </button>
                                )}
                              </div>
                              {childSubs.length > 0 && isSubExpanded && child.categoryFilter && (
                                <div className="pl-4 pr-1 pb-1.5 space-y-0.5">
                                  {childSubs.map(sub => (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() =>
                                        handleMenuNavigation({
                                          path: `/?categorie=${encodeURIComponent(child.categoryFilter!)}&sous_categorie=${encodeURIComponent(sub.name)}`,
                                          categoryFilter: child.categoryFilter,
                                          subcategoryFilter: sub.name
                                        })
                                      }
                                      className="w-full text-left px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-800"
                                    >
                                      • {sub.name}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => { navigate('/commandes'); setMobileMenuOpen(false); }}
                className="flex items-center gap-2 px-3 py-2 bg-gray-50 text-gray-700 rounded-xl font-semibold text-xs"
              >
                <Package className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">Mes Commandes</span>
              </button>
              <button
                onClick={() => { setIsWishlistOpen(true); setMobileMenuOpen(false); }}
                className="flex items-center gap-2 px-3 py-2 bg-gray-50 text-gray-700 rounded-xl font-semibold text-xs"
              >
                <Heart className="w-4 h-4 text-rose-500 shrink-0" />
                <span className="truncate">Favoris ({wishlist.length})</span>
              </button>
              <button
                onClick={() => { setIsChatOpen(true); setMobileMenuOpen(false); }}
                className="col-span-2 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-800 rounded-xl font-semibold text-xs"
              >
                <MessageCircle className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">Chat Conseil</span>
              </button>
              <button
                onClick={() => { setIsAiAdvisorOpen(true); setMobileMenuOpen(false); }}
                className="col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-800 rounded-xl font-semibold text-xs"
              >
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Conseiller Routine IA</span>
              </button>
              {currentUser?.role === 'admin' && (
                <button
                  onClick={() => { setIsAdminMode(!isAdminMode); setMobileMenuOpen(false); }}
                  className="col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-xs"
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>{isAdminMode ? 'Retourner à la boutique' : 'Espace Administrateur'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
    {mobileMenuOpen && (
      <div
        className="fixed inset-0 z-30 bg-slate-950/35 backdrop-blur-[1px] touch-none md:hidden"
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />
    )}
    </>
  );
};
