import React, { Component, Suspense, lazy } from 'react';
import { ShopProvider, useShop } from './context/ShopContext';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { HomeShowcaseSections, HomeBottomReassuranceBar } from './components/HomeShowcaseSections';
import { ProductCatalog } from './components/ProductCatalog';
import { CartDrawer } from './components/CartDrawer';
import { CustomerSupportChat } from './components/CustomerSupportChat';
import { AccountModal } from './components/AccountModal';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import { SeoHeadManager } from './components/SeoHeadManager';
import { CompareBar } from './components/CompareBar';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { useBodyScrollLock } from './utils/scrollLock';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { GoogleMapsReviewsSection } from './components/GoogleMapsReviewsSection';

function isModuleImportError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|ChunkLoadError|Loading chunk/i.test(
    msg
  );
}

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  moduleKey: string
) {
  return lazy(async () => {
    const reloadStorageKey = `myrlan_module_reload_${moduleKey}`;
    try {
      const mod = await importer();
      try {
        sessionStorage.removeItem(reloadStorageKey);
      } catch {
        // Ignore storage errors in restricted contexts
      }
      return mod;
    } catch (firstErr) {
      if (isModuleImportError(firstErr)) {
        // Retry once after a brief delay (covers transient restarts)
        await new Promise(resolve => setTimeout(resolve, 250));
        try {
          const retryMod = await importer();
          try {
            sessionStorage.removeItem(reloadStorageKey);
          } catch {
            // Ignore storage errors
          }
          return retryMod;
        } catch (secondErr) {
          // If the Vite dependency hash or chunk changed while tab was open, reload once cleanly
          try {
            const alreadyReloaded = sessionStorage.getItem(reloadStorageKey) === '1';
            if (!alreadyReloaded && typeof window !== 'undefined') {
              sessionStorage.setItem(reloadStorageKey, '1');
              window.location.reload();
              return new Promise<{ default: T }>(() => {});
            }
          } catch {
            // Ignore storage errors
          }
          throw secondErr;
        }
      }
      throw firstErr;
    }
  });
}

interface ErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

class AppErrorBoundary extends Component<
  { children: React.ReactNode; onReset?: () => void; silentFallback?: boolean },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, isChunkError: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isModuleImportError(error)
    };
  }

  componentDidCatch(error: unknown) {
    console.error('UI ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.silentFallback) {
        return null;
      }
      return (
        <div className="min-h-[45vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {this.state.isChunkError
                ? 'Mise à jour de l’application disponible'
                : 'Une erreur d’affichage est survenue'}
            </h2>
            <p className="text-sm text-slate-600">
              {this.state.isChunkError
                ? 'Une ressource a été mise à jour sur le serveur. Rechargez la page pour continuer.'
                : 'Vous pouvez recharger la page ou revenir à l’accueil de Myrlan Parapharmacie.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors"
              >
                Recharger la page
              </button>
              {this.props.onReset && (
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false, isChunkError: false });
                    this.props.onReset?.();
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  Accueil
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Lazy-loaded heavy modules (kept out of initial storefront bundle)
const AdminDashboard = lazyWithRetry(
  () => import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard })),
  'AdminDashboard'
);
const ProductPage = lazyWithRetry(
  () => import('./components/ProductPage').then(m => ({ default: m.ProductPage })),
  'ProductPage'
);
const CheckoutModal = lazyWithRetry(
  () => import('./components/CheckoutModal').then(m => ({ default: m.CheckoutModal })),
  'CheckoutModal'
);
const AiAdvisorModal = lazyWithRetry(
  () => import('./components/AiAdvisorModal').then(m => ({ default: m.AiAdvisorModal })),
  'AiAdvisorModal'
);
const OrderTrackingModal = lazyWithRetry(
  () => import('./components/OrderTrackingModal').then(m => ({ default: m.OrderTrackingModal })),
  'OrderTrackingModal'
);
const WishlistModal = lazyWithRetry(
  () => import('./components/WishlistModal').then(m => ({ default: m.WishlistModal })),
  'WishlistModal'
);
const FaqAdviceModal = lazyWithRetry(
  () => import('./components/FaqAdviceModal').then(m => ({ default: m.FaqAdviceModal })),
  'FaqAdviceModal'
);
const LegalModal = lazyWithRetry(
  () => import('./components/LegalModal').then(m => ({ default: m.LegalModal })),
  'LegalModal'
);
const CompareModal = lazyWithRetry(
  () => import('./components/CompareModal').then(m => ({ default: m.CompareModal })),
  'CompareModal'
);

const ResetPasswordPage = lazyWithRetry(
  () => import('./pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })),
  'ResetPasswordPage'
);
const ContactPage = lazyWithRetry(
  () => import('./pages/ContactPage').then(m => ({ default: m.ContactPage })),
  'ContactPage'
);
const LegalPages = lazyWithRetry(
  () => import('./pages/LegalPages').then(m => ({ default: m.LegalPages })),
  'LegalPages'
);
const AboutPage = lazyWithRetry(
  () => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })),
  'AboutPage'
);
const AdviceBlogPage = lazyWithRetry(
  () => import('./pages/AdviceBlogPage').then(m => ({ default: m.AdviceBlogPage })),
  'AdviceBlogPage'
);
const BrandsPage = lazyWithRetry(
  () => import('./pages/BrandsPromosPages').then(m => ({ default: m.BrandsPage })),
  'BrandsPage'
);
const PromotionsPage = lazyWithRetry(
  () => import('./pages/BrandsPromosPages').then(m => ({ default: m.PromotionsPage })),
  'PromotionsPage'
);
const AccountPage = lazyWithRetry(
  () => import('./pages/AccountOrdersPage').then(m => ({ default: m.AccountPage })),
  'AccountPage'
);
const OrdersPage = lazyWithRetry(
  () => import('./pages/AccountOrdersPage').then(m => ({ default: m.OrdersPage })),
  'OrdersPage'
);
const OrderConfirmationPage = lazyWithRetry(
  () => import('./pages/OrderConfirmationPage').then(m => ({ default: m.OrderConfirmationPage })),
  'OrderConfirmationPage'
);
const DiagnosticPage = lazyWithRetry(
  () => import('./pages/DiagnosticPage').then(m => ({ default: m.DiagnosticPage })),
  'DiagnosticPage'
);
const AppointmentsPage = lazyWithRetry(
  () => import('./pages/AppointmentsPage').then(m => ({ default: m.AppointmentsPage })),
  'AppointmentsPage'
);
const RoutineBuilderPage = lazyWithRetry(
  () => import('./pages/RoutineBuilderPage').then(m => ({ default: m.RoutineBuilderPage })),
  'RoutineBuilderPage'
);
const ClickCollectExpressPage = lazyWithRetry(
  () => import('./pages/ClickCollectExpressPage').then(m => ({ default: m.ClickCollectExpressPage })),
  'ClickCollectExpressPage'
);

const PageLoader: React.FC = () => (
  <div className="min-h-[45vh] flex items-center justify-center">
    <div className="w-7 h-7 rounded-full border-2 border-blue-200 border-t-blue-700 animate-spin" />
  </div>
);

const StoreContent: React.FC = () => {
  const {
    currentPath,
    selectedProductForDetail,
    navigate,
    isCartOpen,
    isCheckoutOpen,
    isAiAdvisorOpen,
    isChatOpen,
    isOrderTrackingOpen,
    isWishlistOpen,
    isFaqOpen,
    isLegalOpen,
    isAccountOpen,
    isCompareOpen,
    currentUser,
    maintenanceConfig,
    customPages
  } = useShop();

  const isAdmin = currentUser?.role === 'admin';
  if (maintenanceConfig.enabled && currentPath !== '/admin' && !isAdmin) {
    return <MaintenanceScreen message={maintenanceConfig.message} />;
  }

  const hasOpenOverlay =
    isCartOpen ||
    isCheckoutOpen ||
    isAiAdvisorOpen ||
    isChatOpen ||
    isOrderTrackingOpen ||
    isWishlistOpen ||
    isFaqOpen ||
    isLegalOpen ||
    isAccountOpen ||
    isCompareOpen;

  useBodyScrollLock(hasOpenOverlay);

  if (currentPath === '/admin') {
    return (
      <div className="min-h-screen w-full overflow-x-clip bg-slate-50 text-slate-900 font-sans antialiased">
        <AppErrorBoundary onReset={() => navigate('/')}>
          <Suspense fallback={<PageLoader />}>
            <AdminDashboard />
          </Suspense>
        </AppErrorBoundary>
        <AccountModal />
        <Toast />
      </div>
    );
  }

  const renderPage = () => {
    if (currentPath.startsWith('/produit/') && selectedProductForDetail) {
      return (
        <ProductPage
          product={selectedProductForDetail}
          onBack={() => navigate('/')}
        />
      );
    }
    if (currentPath === '/reset-password') {
      return <ResetPasswordPage />;
    }
    if (currentPath === '/diagnostic') {
      return <DiagnosticPage />;
    }
    if (currentPath === '/rendez-vous') {
      return <AppointmentsPage />;
    }
    if (currentPath === '/routine') {
      return <RoutineBuilderPage />;
    }
    if (currentPath === '/click-collect-express') {
      return <ClickCollectExpressPage />;
    }
    if (currentPath === '/contact') {
      return <ContactPage />;
    }
    if (
      currentPath === '/cgv' ||
      currentPath === '/livraison-retours' ||
      currentPath === '/confidentialite' ||
      currentPath === '/mentions-legales'
    ) {
      return <LegalPages route={currentPath} />;
    }
    if (currentPath === '/a-propos') {
      return <AboutPage />;
    }
    if (currentPath === '/conseils') {
      return <AdviceBlogPage />;
    }
    if (currentPath === '/marques') {
      return <BrandsPage />;
    }
    if (currentPath === '/promotions') {
      return <PromotionsPage />;
    }
    if (currentPath === '/compte') {
      return <AccountPage />;
    }
    if (currentPath === '/commandes') {
      return <OrdersPage />;
    }
    if (currentPath.startsWith('/commande-confirmee/')) {
      const orderId = decodeURIComponent(currentPath.replace('/commande-confirmee/', ''));
      return <OrderConfirmationPage orderId={orderId} />;
    }

    const matchedCustomPage =
      currentPath !== '/'
        ? customPages.find(
            p => p.published && (currentPath === `/${p.slug}` || currentPath === `/page/${p.slug}`)
          )
        : undefined;

    if (matchedCustomPage) {
      return (
        <div className="max-w-5xl mx-auto py-8 space-y-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900"
          >
            ← Retour à la boutique
          </button>

          <div className="space-y-6">
            {matchedCustomPage.sections.map(sec => {
              const safeLink =
                sec.buttonLink && sec.buttonLink.startsWith('/') ? sec.buttonLink : '/';

              if (sec.type === 'hero') {
                return (
                  <section
                    key={sec.id}
                    className="bg-gradient-to-r from-blue-900 to-sky-900 text-white rounded-3xl p-8 sm:p-10 shadow-lg space-y-3"
                  >
                    <h1 className="text-2xl sm:text-4xl font-black tracking-tight">{sec.heading}</h1>
                    {sec.subheading && <p className="text-base text-blue-100 font-medium">{sec.subheading}</p>}
                    {sec.content && <p className="text-sm text-blue-200 leading-relaxed whitespace-pre-line">{sec.content}</p>}
                    {sec.buttonText && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => navigate(safeLink)}
                          className="px-5 py-2.5 bg-white text-blue-900 font-bold text-xs rounded-xl hover:bg-blue-50 transition-colors"
                        >
                          {sec.buttonText}
                        </button>
                      </div>
                    )}
                  </section>
                );
              }

              if (sec.type === 'cta') {
                return (
                  <section
                    key={sec.id}
                    className="bg-blue-50 border border-blue-200 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <h2 className="text-lg font-black text-blue-950">{sec.heading}</h2>
                      {sec.subheading && <p className="text-xs font-semibold text-blue-800">{sec.subheading}</p>}
                      {sec.content && <p className="text-sm text-slate-700 whitespace-pre-line">{sec.content}</p>}
                    </div>
                    {sec.buttonText && (
                      <button
                        type="button"
                        onClick={() => navigate(safeLink)}
                        className="px-5 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shrink-0"
                      >
                        {sec.buttonText}
                      </button>
                    )}
                  </section>
                );
              }

              return (
                <section key={sec.id} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-3 shadow-xs">
                  <h2 className="text-xl font-black text-slate-900">{sec.heading}</h2>
                  {sec.subheading && <p className="text-sm font-semibold text-blue-800">{sec.subheading}</p>}
                  {sec.content && <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{sec.content}</p>}
                </section>
              );
            })}
          </div>
        </div>
      );
    }

    return null;
  };

  const pageContent = renderPage();
  const isHomeView = pageContent === null;

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white text-gray-900 font-sans antialiased selection:bg-blue-500 selection:text-white">
      <Navbar />

      {isHomeView ? (
        <main className="flex-1 min-w-0 w-full">
          <AppErrorBoundary key="home" onReset={() => navigate('/')}>
            <HeroBanner />
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
              <HomeShowcaseSections />
              <ProductCatalog />
              <HomeBottomReassuranceBar />
              <GoogleMapsReviewsSection />
            </div>
          </AppErrorBoundary>
        </main>
      ) : (
        <main className="flex-1 min-w-0 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
          <AppErrorBoundary key={currentPath} onReset={() => navigate('/')}>
            <Suspense fallback={<PageLoader />}>
              {pageContent}
            </Suspense>
          </AppErrorBoundary>
        </main>
      )}

      <Footer />

      {/* Overlays & Modals */}
      <CartDrawer />
      <CustomerSupportChat />
      <AccountModal />
      <CompareBar />
      <AppErrorBoundary silentFallback>
        <Suspense fallback={null}>
          {isCheckoutOpen && <CheckoutModal />}
          {isAiAdvisorOpen && <AiAdvisorModal />}
          {isOrderTrackingOpen && <OrderTrackingModal />}
          {isWishlistOpen && <WishlistModal />}
          {isFaqOpen && <FaqAdviceModal />}
          {isLegalOpen && <LegalModal />}
          {isCompareOpen && <CompareModal />}
        </Suspense>
      </AppErrorBoundary>
      <Toast />
      <CookieConsentBanner />
    </div>
  );
};

export default function App() {
  return (
    <ShopProvider>
      <SeoHeadManager />
      <StoreContent />
    </ShopProvider>
  );
}
