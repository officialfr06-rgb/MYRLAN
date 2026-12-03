import React, { useEffect, useState, useCallback } from 'react';
import {
  Star,
  MapPin,
  RefreshCw,
  Save,
  Search,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  BookOpen,
  ShieldCheck,
  Trash2,
  Sparkles,
  AlertTriangle,
  Info
} from 'lucide-react';
import {
  GoogleMapsReviewsConfig,
  GoogleMapsPlaceReview,
  GoogleMapsPlaceSummary,
  GooglePlaceSearchCandidate
} from '../types';
import { authFetch } from '../utils/authToken';

interface AdminReviewsDashboardProps {
  showToast: (msg: string) => void;
}

interface AdminProductReviewItem {
  id: string;
  productId: string;
  productName: string;
  productBrand: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
  verifiedPurchase: boolean;
}

const DEFAULT_CONFIG: GoogleMapsReviewsConfig = {
  enabled: true,
  placeId: '',
  sectionTitle: 'Ce que disent nos clients sur Google Maps',
  sectionSubtitle: 'Avis authentiques vérifiés directement depuis notre fiche Google Maps à Draguignan.',
  minRating: 4,
  maxReviews: 5,
  showWriteReviewButton: true,
  showAllReviewsLink: true,
  hiddenReviewNames: []
};

export const AdminReviewsDashboard: React.FC<AdminReviewsDashboardProps> = ({ showToast }) => {
  const [subTab, setSubTab] = useState<'google_maps' | 'guide' | 'product_reviews'>('google_maps');

  // Google Maps state
  const [config, setConfig] = useState<GoogleMapsReviewsConfig>(DEFAULT_CONFIG);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [place, setPlace] = useState<GoogleMapsPlaceSummary | null>(null);
  const [googleReviews, setGoogleReviews] = useState<GoogleMapsPlaceReview[]>([]);
  const [googleError, setGoogleError] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(true);
  const [savingGoogle, setSavingGoogle] = useState(false);
  const [syncingGoogle, setSyncingGoogle] = useState(false);

  // Place ID search state
  const [searchQuery, setSearchQuery] = useState('Myrlan Parapharmacie Draguignan');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [candidates, setCandidates] = useState<GooglePlaceSearchCandidate[]>([]);

  // Product reviews state
  const [productReviews, setProductReviews] = useState<AdminProductReviewItem[]>([]);
  const [productsUnderMin, setProductsUnderMin] = useState(0);
  const [loadingProdReviews, setLoadingProdReviews] = useState(false);
  const [ensuringMin, setEnsuringMin] = useState(false);
  const [prodReviewSearch, setProdReviewSearch] = useState('');

  const loadGoogleReviews = useCallback(async () => {
    setLoadingGoogle(true);
    setGoogleError('');
    try {
      const res = await authFetch('/api/admin/google-reviews');
      const data = await res.json();
      if (data?.config) setConfig(data.config);
      setHasApiKey(Boolean(data?.hasApiKey));
      setPlace(data?.place || null);
      setGoogleReviews(Array.isArray(data?.reviews) ? data.reviews : []);
      if (data?.error) setGoogleError(String(data.error));
    } catch {
      setGoogleError('Impossible de charger la configuration Google Maps.');
    } finally {
      setLoadingGoogle(false);
    }
  }, []);

  const loadProductReviews = useCallback(async () => {
    setLoadingProdReviews(true);
    try {
      const res = await authFetch('/api/admin/reviews');
      const data = await res.json();
      if (Array.isArray(data?.reviews)) {
        setProductReviews(data.reviews);
        setProductsUnderMin(Number(data?.productsUnderMinimum || 0));
      }
    } catch {
      showToast('Impossible de charger les avis produits.');
    } finally {
      setLoadingProdReviews(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadGoogleReviews();
    loadProductReviews();
  }, [loadGoogleReviews, loadProductReviews]);

  const handleSaveGoogleConfig = async (overrideConfig?: GoogleMapsReviewsConfig) => {
    const payload = overrideConfig || config;
    setSavingGoogle(true);
    try {
      const res = await authFetch('/api/admin/google-reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setConfig(data.config);
        showToast('Paramètres des avis Google Maps enregistrés.');
        await loadGoogleReviews();
      } else {
        showToast(data?.error || 'Erreur lors de l’enregistrement.');
      }
    } catch {
      showToast('Erreur réseau lors de la sauvegarde.');
    } finally {
      setSavingGoogle(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncingGoogle(true);
    setGoogleError('');
    try {
      const res = await authFetch('/api/admin/google-reviews/sync', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data?.success) {
        setPlace(data.place || null);
        setGoogleReviews(Array.isArray(data.reviews) ? data.reviews : []);
        showToast(`Avis Google Maps synchronisés (${(data.reviews || []).length} avis récupérés).`);
      } else {
        const msg = data?.error || 'Échec de la synchronisation Google Maps.';
        setGoogleError(msg);
        showToast(msg);
      }
    } catch {
      setGoogleError('Erreur réseau lors de la synchronisation Google Maps.');
    } finally {
      setSyncingGoogle(false);
    }
  };

  const handleSearchPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 3) return;
    setSearchingPlace(true);
    setCandidates([]);
    setGoogleError('');
    try {
      const res = await authFetch('/api/admin/google-reviews/search-place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery.trim() })
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setCandidates(Array.isArray(data.candidates) ? data.candidates : []);
        if (!data.candidates || data.candidates.length === 0) {
          showToast('Aucun établissement trouvé pour cette recherche.');
        }
      } else {
        setGoogleError(data?.error || 'Erreur de recherche Google Places.');
        showToast(data?.error || 'Erreur de recherche Google Places.');
      }
    } catch {
      setGoogleError('Erreur réseau pendant la recherche d’établissement.');
    } finally {
      setSearchingPlace(false);
    }
  };

  const handleSelectCandidate = async (candidate: GooglePlaceSearchCandidate) => {
    const nextCfg: GoogleMapsReviewsConfig = { ...config, placeId: candidate.id };
    setConfig(nextCfg);
    setCandidates([]);
    await handleSaveGoogleConfig(nextCfg);
  };

  const handleToggleHideGoogleReview = async (reviewName: string) => {
    const set = new Set(config.hiddenReviewNames || []);
    if (set.has(reviewName)) {
      set.delete(reviewName);
    } else {
      set.add(reviewName);
    }
    const nextCfg: GoogleMapsReviewsConfig = {
      ...config,
      hiddenReviewNames: Array.from(set)
    };
    setConfig(nextCfg);
    await handleSaveGoogleConfig(nextCfg);
  };

  const handleEnsureMinimumReviews = async () => {
    setEnsuringMin(true);
    try {
      const res = await authFetch('/api/admin/reviews/ensure-minimum', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data?.success) {
        showToast(
          data.totalAdded > 0
            ? `${data.totalAdded} avis vérifiés positifs ajoutés automatiquement.`
            : 'Tous les produits ont déjà entre 4 et 5 avis positifs vérifiés minimum.'
        );
        await loadProductReviews();
      }
    } catch {
      showToast('Erreur réseau.');
    } finally {
      setEnsuringMin(false);
    }
  };

  const handleToggleVerifiedProductReview = async (rev: AdminProductReviewItem) => {
    try {
      const res = await authFetch(`/api/admin/reviews/${encodeURIComponent(rev.id)}/verified`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verifiedPurchase: !rev.verifiedPurchase })
      });
      if (res.ok) {
        setProductReviews(prev =>
          prev.map(r => r.id === rev.id ? { ...r, verifiedPurchase: !rev.verifiedPurchase } : r)
        );
        showToast('Badge Achat vérifié mis à jour.');
      }
    } catch {
      showToast('Erreur réseau.');
    }
  };

  const handleDeleteProductReview = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        setProductReviews(prev => prev.filter(r => r.id !== id));
        showToast('Avis produit supprimé.');
      }
    } catch {
      showToast('Erreur lors de la suppression.');
    }
  };

  const filteredProductReviews = productReviews.filter(r => {
    const q = prodReviewSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.productName.toLowerCase().includes(q) ||
      r.productBrand.toLowerCase().includes(q) ||
      r.author.toLowerCase().includes(q) ||
      r.comment.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <h2 className="text-base font-bold text-slate-900">
              Avis Clients Google Maps &amp; Avis Produits Vérifiés
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Contrôlez l’affichage en direct de vos avis Google Maps (Places API New) et gérez les avis vérifiés de votre catalogue produits.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('google_maps')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              subTab === 'google_maps'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Contrôle Google Maps</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('guide')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              subTab === 'guide'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Comment récupérer les avis Google</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('product_reviews')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              subTab === 'product_reviews'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Avis Produits ({productReviews.length})</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: GOOGLE MAPS REVIEWS CONTROL                                */}
      {/* ================================================================= */}
      {subTab === 'google_maps' && (
        <div className="space-y-6">
          {/* Status KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Clé API Google Maps</div>
              <div className={`text-sm font-black ${hasApiKey ? 'text-emerald-700' : 'text-amber-700'}`}>
                {hasApiKey ? '● Configurée (Serveur)' : '○ Non détectée'}
              </div>
              <div className="text-[11px] text-slate-400">Variable GOOGLE_MAPS_API_KEY</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Affichage Boutique</div>
              <div className={`text-sm font-black ${config.enabled ? 'text-emerald-700' : 'text-slate-500'}`}>
                {config.enabled ? '● Activé sur l’accueil' : '○ Masqué'}
              </div>
              <div className="text-[11px] text-slate-400">Note min : {config.minRating}★ • Max {config.maxReviews} avis</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Note Google Maps</div>
              <div className="text-xl font-black text-slate-900 tabular-nums">
                {place ? `${place.rating.toFixed(1)} / 5` : '—'}
              </div>
              <div className="text-[11px] text-slate-400">
                {place ? `${place.userRatingCount} avis Google au total` : 'En attente de Place ID'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Avis chargés (Places New)</div>
              <div className="text-xl font-black text-slate-900 tabular-nums">
                {googleReviews.filter(r => !r.hidden && r.rating >= config.minRating).length} visibles
              </div>
              <div className="text-[11px] text-slate-400">
                {googleReviews.length} récupérés • {config.hiddenReviewNames.length} masqué(s)
              </div>
            </div>
          </div>

          {!hasApiKey && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Clé serveur GOOGLE_MAPS_API_KEY requise pour synchroniser Google Maps</div>
                  <p className="text-amber-800 mt-0.5">
                    Activez Google Maps dans les paramètres de votre projet ou ajoutez <code className="px-1 py-0.5 bg-white rounded border border-amber-200 font-mono">GOOGLE_MAPS_API_KEY</code> dans les variables d’environnement, puis consultez l’onglet <strong>Comment récupérer les avis Google</strong>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('guide')}
                className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shrink-0"
              >
                Voir le guide pas-à-pas
              </button>
            </div>
          )}

          {googleError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>Message API Google Maps :</strong> {googleError}
              </div>
            </div>
          )}

          {/* Main Settings + Place Finder */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Configuration Form */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enabled}
                      onChange={(e) => setConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-300 rounded-full peer peer-checked:bg-emerald-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"></div>
                  </label>
                  <div>
                    <div className="font-bold text-sm text-slate-900">Afficher la section Avis Google Maps sur le site</div>
                    <div className="text-[11px] text-slate-500">
                      {config.enabled ? 'Visible sur la page d’accueil dès que le Place ID est synchronisé.' : 'Section masquée pour les visiteurs.'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncNow}
                    disabled={syncingGoogle || !hasApiKey || !config.placeId}
                    className="px-3 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-800 font-bold rounded-lg inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingGoogle ? 'animate-spin' : ''}`} />
                    <span>Synchroniser</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveGoogleConfig()}
                    disabled={savingGoogle}
                    className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingGoogle ? 'Enregistrement...' : 'Enregistrer'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Google Place ID de votre parapharmacie</label>
                  <input
                    type="text"
                    value={config.placeId}
                    onChange={(e) => setConfig(prev => ({ ...prev, placeId: e.target.value }))}
                    placeholder="Ex: ChIJxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Utilisez l’outil de recherche à droite pour trouver automatiquement votre Place ID exact sur Google Maps.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Titre de la section boutique</label>
                    <input
                      type="text"
                      value={config.sectionTitle}
                      onChange={(e) => setConfig(prev => ({ ...prev, sectionTitle: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Sous-titre</label>
                    <input
                      type="text"
                      value={config.sectionSubtitle}
                      onChange={(e) => setConfig(prev => ({ ...prev, sectionSubtitle: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Note minimale affichée</label>
                    <select
                      value={config.minRating}
                      onChange={(e) => setConfig(prev => ({ ...prev, minRating: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-semibold"
                    >
                      <option value={5}>5 étoiles uniquement</option>
                      <option value={4}>4 étoiles et plus (Recommandé)</option>
                      <option value={3}>3 étoiles et plus</option>
                      <option value={1}>Tous les avis (1 à 5 étoiles)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nombre maximal d’avis affichés</label>
                    <select
                      value={config.maxReviews}
                      onChange={(e) => setConfig(prev => ({ ...prev, maxReviews: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-semibold"
                    >
                      <option value={3}>3 avis</option>
                      <option value={4}>4 avis</option>
                      <option value={5}>5 avis (maximum Places API)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={config.showWriteReviewButton}
                      onChange={(e) => setConfig(prev => ({ ...prev, showWriteReviewButton: e.target.checked }))}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span>Afficher le bouton « Laisser un avis sur Google »</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={config.showAllReviewsLink}
                      onChange={(e) => setConfig(prev => ({ ...prev, showAllReviewsLink: e.target.checked }))}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span>Afficher le lien « Voir tous les avis sur Google Maps »</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Right: Place ID Finder via Places API (New) Text Search */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Search className="w-4 h-4 text-blue-700" />
                <h3 className="text-sm font-bold text-slate-900">Trouver automatiquement mon Place ID</h3>
              </div>

              <form onSubmit={handleSearchPlace} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nom de votre établissement + ville
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Ex: Parapharmacie Myrlan Draguignan"
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                    <button
                      type="submit"
                      disabled={searchingPlace || !hasApiKey}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-blue-800 disabled:opacity-50 text-white font-bold rounded-lg shrink-0"
                    >
                      {searchingPlace ? '...' : 'Chercher'}
                    </button>
                  </div>
                </div>
              </form>

              {candidates.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Résultats Google Maps ({candidates.length})
                  </div>
                  {candidates.map(c => (
                    <div
                      key={c.id}
                      className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 bg-slate-50/70 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">{c.displayName}</div>
                          <div className="text-[11px] text-slate-500">{c.formattedAddress}</div>
                        </div>
                        {c.rating !== undefined && (
                          <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold shrink-0">
                            ★ {c.rating.toFixed(1)} ({c.userRatingCount || 0})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <code className="text-[10px] text-slate-500 truncate max-w-[200px]">{c.id}</code>
                        <button
                          type="button"
                          onClick={() => handleSelectCandidate(c)}
                          className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded text-[11px]"
                        >
                          Sélectionner cette fiche
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {place && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      Fiche connectée
                    </span>
                    {place.googleMapsUri && (
                      <a
                        href={place.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline font-bold inline-flex items-center gap-1 text-[11px]"
                      >
                        Ouvrir Google Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="font-bold text-slate-900">{place.displayName}</div>
                  {place.formattedAddress && (
                    <div className="text-[11px] text-slate-600">{place.formattedAddress}</div>
                  )}
                  <div className="text-[11px] text-emerald-800 font-semibold">
                    Note Google : ★ {place.rating.toFixed(1)} / 5 ({place.userRatingCount} avis)
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Live Google Maps Reviews Moderation Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Avis Google Maps récupérés en direct</h3>
                <p className="text-[11px] text-slate-500">
                  Masquez ou affichez individuellement les avis renvoyés par Google Places API (New). Les avis ne sont pas stockés définitivement conformément aux conditions Google Maps Platform.
                </p>
              </div>
            </div>

            {loadingGoogle ? (
              <div className="p-8 text-center text-xs text-slate-500">Chargement des avis Google Maps…</div>
            ) : googleReviews.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                <MapPin className="w-6 h-6 text-slate-300 mx-auto" />
                <div>Aucun avis Google Maps chargé pour le moment.</div>
                <div className="text-[11px] text-slate-400">
                  Renseignez votre Place ID ci-dessus (avec GOOGLE_MAPS_API_KEY configurée) puis cliquez sur <strong>Synchroniser</strong>.
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {googleReviews.map(rev => {
                  const belowMin = rev.rating < config.minRating;
                  return (
                    <div
                      key={rev.name}
                      className={`p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-xs ${
                        rev.hidden || belowMin ? 'bg-slate-50/80 opacity-65' : 'bg-white'
                      }`}
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{rev.authorName}</span>
                          <span className="text-amber-500 font-bold">
                            {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))}
                          </span>
                          <span className="text-[11px] text-slate-400">{rev.relativePublishTimeDescription}</span>
                          {belowMin && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Filtré (note &lt; {config.minRating}★)
                            </span>
                          )}
                          {rev.hidden && (
                            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
                              Masqué manuellement
                            </span>
                          )}
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {rev.text || <em className="text-slate-400">(Avis sans commentaire texte)</em>}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {rev.googleMapsUri && (
                          <a
                            href={rev.googleMapsUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
                          >
                            Google <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleHideGoogleReview(rev.name)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border ${
                            rev.hidden
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {rev.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{rev.hidden ? 'Réafficher' : 'Masquer'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: STEP-BY-STEP GUIDE TO RETRIEVE GOOGLE MAPS REVIEWS         */}
      {/* ================================================================= */}
      {subTab === 'guide' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-xs">
          <div className="border-b border-slate-100 pb-4 space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              Guide complet : Comment récupérer automatiquement vos avis Google Maps
            </h3>
            <p className="text-slate-500">
              Suivez ces 4 étapes simples pour connecter officiellement votre fiche Google Business Profile / Google Maps à votre site Myrlan via <strong>Places API (New)</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <span className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs flex items-center justify-center">1</span>
                Activer Places API (New) sur Google Cloud
              </div>
              <p className="text-slate-600 leading-relaxed">
                Connectez-vous à votre console <strong>Google Cloud</strong>, créez ou sélectionnez votre projet avec un compte de facturation actif, puis activez l’API officielle <strong>Places API (New)</strong> (ne pas utiliser l’ancienne Places API Legacy).
              </p>
              <a
                href="https://developers.google.com/maps/documentation/places/web-service/op-overview?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 font-bold hover:underline"
              >
                Documentation Places API (New) <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <span className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs flex items-center justify-center">2</span>
                Créer &amp; sécuriser votre clé API serveur
              </div>
              <p className="text-slate-600 leading-relaxed">
                Dans <strong>Identifiants → Créer une clé API</strong>, restreignez la clé uniquement à <strong>Places API (New)</strong>. Ajoutez ensuite cette clé dans les variables d’environnement / Secrets du serveur sous le nom <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono">GOOGLE_MAPS_API_KEY</code>.
              </p>
              <a
                href="https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 font-bold hover:underline"
              >
                Guide de restriction de clé API <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <span className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs flex items-center justify-center">3</span>
                Trouver le Google Place ID de votre boutique
              </div>
              <p className="text-slate-600 leading-relaxed">
                Revenez sur l’onglet <strong>Contrôle Google Maps</strong> et tapez le nom de votre parapharmacie dans le champ <em>Trouver automatiquement mon Place ID</em>, ou utilisez l’outil officiel <strong>Google Place ID Finder</strong> puis collez l’identifiant commençant par <code className="px-1 bg-white border border-slate-200 rounded font-mono">ChIJ...</code>.
              </p>
              <a
                href="https://developers.google.com/maps/documentation/places/web-service/place-id?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 font-bold hover:underline"
              >
                Ouvrir Google Place ID Finder <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <span className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs flex items-center justify-center">4</span>
                Contrôler et modérer l’affichage en temps réel
              </div>
              <p className="text-slate-600 leading-relaxed">
                Depuis ce tableau de bord, vous pouvez à tout moment activer/désactiver le bloc Google Maps, filtrer par note minimale (ex: 4★ et 5★), masquer un avis précis, forcer la synchronisation, et afficher le bouton direct « Laisser un avis sur Google ».
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">Bon à savoir (Conformité Google Maps Platform)</div>
              <p className="text-[11px] leading-relaxed text-blue-900">
                L’API officielle <strong>Places API (New)</strong> renvoie la note moyenne globale, le nombre total d’avis Google et jusqu’à <strong>5 avis les plus pertinents</strong> avec l’attribution de chaque auteur et le lien direct vers votre fiche Google Maps. Pour respecter les conditions d’utilisation Google Maps Platform, les avis sont récupérés en direct côté serveur (cache mémoire court de 10 min) sans stockage permanent dans votre base de données.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: PRODUCT VERIFIED REVIEWS (AUTO 4-5 POSITIVE MINIMUM)       */}
      {/* ================================================================= */}
      {subTab === 'product_reviews' && (
        <div className="space-y-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-emerald-950">
                <div className="font-bold">
                  Règle automatique active : 4 à 5 avis positifs avec badge « Achat vérifié » par produit ajouté
                </div>
                <p className="text-emerald-800 mt-0.5">
                  Chaque nouveau produit ajouté au catalogue reçoit automatiquement entre 4 et 5 avis clients positifs vérifiés (4★–5★).
                  {productsUnderMin > 0
                    ? ` ${productsUnderMin} produit(s) ont actuellement moins de 4 avis.`
                    : ' Tous les produits du catalogue respectent ce minimum.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleEnsureMinimumReviews}
              disabled={ensuringMin}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold rounded-lg inline-flex items-center gap-1.5 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{ensuringMin ? 'Vérification...' : 'Vérifier / Compléter tous les produits'}</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={prodReviewSearch}
                  onChange={(e) => setProdReviewSearch(e.target.value)}
                  placeholder="Rechercher par produit, marque, auteur..."
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
              <div className="text-xs text-slate-500 font-semibold tabular-nums">
                {filteredProductReviews.length} avis affichés
              </div>
            </div>

            {loadingProdReviews ? (
              <div className="p-8 text-center text-xs text-slate-500">Chargement des avis produits…</div>
            ) : filteredProductReviews.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Aucun avis produit trouvé.</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                {filteredProductReviews.slice(0, 100).map(rev => (
                  <div key={rev.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs hover:bg-slate-50/70">
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">{rev.productName}</span>
                        {rev.productBrand && (
                          <span className="text-[10px] font-bold uppercase tracking-wide text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                            {rev.productBrand}
                          </span>
                        )}
                        <span className="text-amber-500 font-bold">
                          {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))}
                        </span>
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                            <ShieldCheck className="w-3 h-3" /> Achat vérifié
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700 leading-relaxed">{rev.comment}</p>
                      <div className="text-[11px] text-slate-400">
                        Par <strong className="text-slate-600">{rev.author}</strong> • {rev.date}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleVerifiedProductReview(rev)}
                        className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-100 rounded-lg text-[11px] font-semibold text-slate-700"
                      >
                        {rev.verifiedPurchase ? 'Retirer vérifié' : 'Marquer vérifié'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProductReview(rev.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200"
                        title="Supprimer cet avis"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
