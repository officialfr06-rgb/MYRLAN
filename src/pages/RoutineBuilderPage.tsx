import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, Sun, Moon, ShoppingBag, Printer, CheckCircle, AlertTriangle,
  Sparkles, ShieldCheck, RotateCcw, Plus, X
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { Product, SafetySensitivityProfile } from '../types';
import { analyzeProductSafety } from '../utils/pharmacySafety';
import { decodeProductInci } from '../utils/inciDecoder';

type RoutineMode = 'skincare' | 'cure';

interface RoutineSlotDef {
  id: string;
  stepNumber: number;
  title: string;
  moment: 'Matin & Soir' | 'Matin' | 'Soir' | 'Cure Quotidienne';
  tip: string;
  preferredCategories: string[];
  keywords: string[];
}

const SKINCARE_SLOTS: RoutineSlotDef[] = [
  {
    id: 'cleanse',
    stepNumber: 1,
    title: 'Nettoyant doux',
    moment: 'Matin & Soir',
    tip: 'Appliquez sur peau humide puis rincez à l’eau tiède sans frotter pour préserver le film hydrolipidique.',
    preferredCategories: ['Hygiène et soins lavants', 'Soins du visage'],
    keywords: ['micellaire', 'nettoyant', 'gel', 'surgras', 'doux']
  },
  {
    id: 'serum',
    stepNumber: 2,
    title: 'Sérum actif ciblé',
    moment: 'Matin & Soir',
    tip: 'Déposez 3 à 4 gouttes sur peau encore légèrement humide et patientez 60 secondes avant la crème.',
    preferredCategories: ['Soins du visage'],
    keywords: ['sérum', 'hyaluronique', 'b5', 'niacinamide', 'booster', 'concentré']
  },
  {
    id: 'cream',
    stepNumber: 3,
    title: 'Crème ou Soin réparateur',
    moment: 'Matin & Soir',
    tip: 'Scelle l’hydratation du sérum et renforce la barrière cutanée (texture plus riche le soir si besoin).',
    preferredCategories: ['Soins du visage', 'Soins du corps', 'Bébé', 'Maquillage correcteur'],
    keywords: ['crème', 'baume', 'fluide', 'lait', 'huile', 'apaisant']
  },
  {
    id: 'spf',
    stepNumber: 4,
    title: 'Protection Solaire SPF',
    moment: 'Matin',
    tip: 'Toujours en dernière étape de la routine du matin pour bloquer les UVA/UVB et prévenir les taches.',
    preferredCategories: ['Protection solaire', 'Soins du visage', 'Maquillage correcteur'],
    keywords: ['spf', 'solaire', 'uv', 'invisible', 'protection']
  }
];

const CURE_SLOTS: RoutineSlotDef[] = [
  {
    id: 'supplement',
    stepNumber: 1,
    title: 'Complément alimentaire ciblé',
    moment: 'Cure Quotidienne',
    tip: 'À prendre le matin au cours d’un repas avec un grand verre d’eau (espacer de 2h avec thé ou café).',
    preferredCategories: ['Compléments alimentaires'],
    keywords: ['magnésium', 'vitamine', 'kératine', 'probiotique', 'zinc', 'gélule', 'cure']
  },
  {
    id: 'targeted_care',
    stepNumber: 2,
    title: 'Soin corps ou capillaire',
    moment: 'Soir',
    tip: 'Appliquez le soir sur peau propre ou cuir chevelu pour accompagner l’action de la cure interne.',
    preferredCategories: ['Soins du corps', 'Cheveux et cuir chevelu', 'Soins du visage'],
    keywords: ['huile', 'baume', 'shampooing', 'shampoing', 'lait', 'lotion', 'argan']
  },
  {
    id: 'hygiene_comfort',
    stepNumber: 3,
    title: 'Hygiène & Confort quotidien',
    moment: 'Matin & Soir',
    tip: 'Nettoyage physiologique doux ou geste d’hygiène quotidienne adapté à toute la famille.',
    preferredCategories: ['Hygiène et soins lavants', 'Bien-être et confort', 'Bébé'],
    keywords: ['lavant', 'doux', 'eau', 'spray', 'hygiène', 'surgras']
  }
];

const PROFILE_FILTERS: { id: SafetySensitivityProfile; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'sensitive', label: 'Peau sensible' },
  { id: 'pregnancy', label: 'Grossesse' },
  { id: 'child', label: 'Enfant' }
];

function matchSlotForProduct(product: Product, slots: RoutineSlotDef[]): string {
  const haystack = `${product.name} ${product.category} ${product.description}`.toLowerCase();
  let bestSlotId = slots[0]?.id || '';
  let bestScore = -1;
  for (const s of slots) {
    let score = 0;
    if (s.preferredCategories.includes(product.category)) score += 6;
    for (const kw of s.keywords) {
      if (haystack.includes(kw)) score += 4;
    }
    if (score > bestScore) {
      bestScore = score;
      bestSlotId = s.id;
    }
  }
  return bestSlotId;
}

export const RoutineBuilderPage: React.FC = () => {
  const {
    products, currentSearch, addToCart, setAppliedPromo, setIsCartOpen,
    navigate, setSelectedProductForDetail, showToast
  } = useShop();

  const [mode, setMode] = useState<RoutineMode>('skincare');
  const [safetyProfile, setSafetyProfile] = useState<SafetySensitivityProfile>('standard');
  const [selectedBySlot, setSelectedBySlot] = useState<Record<string, string>>({});
  const [activePickerSlot, setActivePickerSlot] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showAllCatalogInPicker, setShowAllCatalogInPicker] = useState(false);

  const slots = mode === 'skincare' ? SKINCARE_SLOTS : CURE_SLOTS;
  const inStockProducts = useMemo(() => products.filter(p => p.stock > 0), [products]);

  // Pre-fill default compatible products or handle ?productId=...
  useEffect(() => {
    if (inStockProducts.length === 0) return;
    const params = new URLSearchParams(currentSearch || window.location.search);
    const requestedProductId = params.get('productId');
    const requestedProd = requestedProductId
      ? inStockProducts.find(p => p.id === requestedProductId || p.slug === requestedProductId)
      : undefined;

    if (requestedProd && requestedProd.category.toLowerCase().includes('compléments') && mode !== 'cure') {
      setMode('cure');
      return;
    }

    setSelectedBySlot(prev => {
      const next: Record<string, string> = {};
      const usedIds = new Set<string>();

      if (requestedProd) {
        const targetSlotId = matchSlotForProduct(requestedProd, slots);
        if (targetSlotId) {
          next[targetSlotId] = requestedProd.id;
          usedIds.add(requestedProd.id);
        }
      }

      for (const s of slots) {
        if (next[s.id]) continue;
        const existingId = prev[s.id];
        const existingValid = existingId && inStockProducts.some(p => p.id === existingId) && !usedIds.has(existingId);
        if (existingValid) {
          next[s.id] = existingId;
          usedIds.add(existingId);
          continue;
        }
        // Pick best matching in-stock product respecting safetyProfile when possible
        const scored = inStockProducts
          .filter(p => !usedIds.has(p.id))
          .map(p => {
            const safety = analyzeProductSafety(p, safetyProfile);
            const hasWarning = safety.findings.some(f => f.severity === 'warning');
            const text = `${p.name} ${p.category} ${p.description}`.toLowerCase();
            let score = 0;
            if (s.preferredCategories.includes(p.category)) score += 8;
            for (const kw of s.keywords) {
              if (text.includes(kw)) score += 4;
            }
            if (!hasWarning) score += 10;
            score += p.rating;
            return { p, score };
          })
          .sort((a, b) => b.score - a.score);

        if (scored[0]) {
          next[s.id] = scored[0].p.id;
          usedIds.add(scored[0].p.id);
        }
      }
      return next;
    });
  }, [inStockProducts, mode, safetyProfile, currentSearch]);

  const selectedEntries = useMemo(() => {
    return slots
      .map(slot => {
        const prodId = selectedBySlot[slot.id];
        const product = inStockProducts.find(p => p.id === prodId) || null;
        return { slot, product };
      });
  }, [slots, selectedBySlot, inStockProducts]);

  const selectedProducts = useMemo(() => {
    const seen = new Set<string>();
    const list: { slot: RoutineSlotDef; product: Product }[] = [];
    for (const entry of selectedEntries) {
      if (entry.product && !seen.has(entry.product.id)) {
        seen.add(entry.product.id);
        list.push({ slot: entry.slot, product: entry.product });
      }
    }
    return list;
  }, [selectedEntries]);

  const packUnlocked = selectedProducts.length >= 3;
  const rawSubtotal = selectedProducts.reduce((sum, item) => sum + item.product.price, 0);
  const discountAmount = packUnlocked ? Number(((rawSubtotal * 5) / 100).toFixed(2)) : 0;
  const finalPackPrice = Number(Math.max(0, rawSubtotal - discountAmount).toFixed(2));

  const pickerCandidates = useMemo(() => {
    if (!activePickerSlot) return [];
    const slotDef = slots.find(s => s.id === activePickerSlot);
    if (!slotDef) return [];
    const q = pickerSearch.trim().toLowerCase();
    const alreadyUsed = new Set(
      Object.entries(selectedBySlot)
        .filter(([k]) => k !== activePickerSlot)
        .map(([, v]) => v)
    );

    return inStockProducts
      .filter(p => !alreadyUsed.has(p.id))
      .filter(p => {
        if (q) {
          return (
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
          );
        }
        if (showAllCatalogInPicker) return true;
        const text = `${p.name} ${p.category} ${p.description}`.toLowerCase();
        return slotDef.preferredCategories.includes(p.category) || slotDef.keywords.some(k => text.includes(k));
      })
      .sort((a, b) => b.rating - a.rating);
  }, [activePickerSlot, slots, pickerSearch, showAllCatalogInPicker, inStockProducts, selectedBySlot]);

  const handleAddPackToCart = () => {
    if (selectedProducts.length === 0) return;
    selectedProducts.forEach(({ product }) => addToCart(product, 1));
    if (packUnlocked) {
      setAppliedPromo({
        id: 'pack-routine-5',
        code: 'PACKROUTINE5',
        discountPercent: 5,
        minOrder: 0,
        description: 'Remise Pack Routine Matin / Soir (3+ soins)',
        active: true
      });
      showToast(`Routine ajoutée au panier avec la remise Pack -5 % (${selectedProducts.length} soins).`);
    } else {
      showToast(`${selectedProducts.length} soin(s) ajouté(s) au panier. Ajoutez 3 soins pour -5 %.`);
    }
    setIsCartOpen(true);
  };

  const handleResetRoutine = () => {
    setSelectedBySlot({});
    setActivePickerSlot(null);
    showToast('Sélection de routine réinitialisée.');
  };

  const morningSteps = selectedProducts.filter(
    s => s.slot.moment === 'Matin & Soir' || s.slot.moment === 'Matin' || s.slot.moment === 'Cure Quotidienne'
  );
  const eveningSteps = selectedProducts.filter(
    s => s.slot.moment === 'Matin & Soir' || s.slot.moment === 'Soir'
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 print:hidden">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Créateur de Routine Myrlan</span>
            <span aria-hidden="true">·</span>
            <span>Ordre d’application Matin &amp; Soir</span>
            <span aria-hidden="true">·</span>
            <span>Remise Pack -5 % dès 3 soins</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Composez votre Routine Matin &amp; Soir sur-mesure
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sélectionnez vos soins étape par étape selon votre sensibilité. Dès 3 produits distincts, la remise Pack Routine de 5 % s’applique automatiquement dans votre panier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/diagnostic')}
            className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors"
          >
            Ou lancer le Diagnostic guidé
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Catalogue</span>
          </button>
        </div>
      </div>

      {/* Controls Bar: Mode & Safety Profile */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => { setMode('skincare'); setActivePickerSlot(null); }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              mode === 'skincare' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Routine Visage (4 étapes)
          </button>
          <button
            type="button"
            onClick={() => { setMode('cure'); setActivePickerSlot(null); }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              mode === 'cure' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cure &amp; Bien-être (3 étapes)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mr-1">
            <ShieldCheck className="w-4 h-4 text-blue-700" /> Profil tolérance :
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {PROFILE_FILTERS.map(prof => (
              <button
                key={prof.id}
                type="button"
                onClick={() => setSafetyProfile(prof.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  safetyProfile === prof.id ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {prof.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Left: Interactive Step Cards */}
        <div className="lg:col-span-7 space-y-4 print:hidden">
          {selectedEntries.map(({ slot, product }) => {
            const safety = product ? analyzeProductSafety(product, safetyProfile) : null;
            const hasWarning = safety ? safety.findings.some(f => f.severity === 'warning') : false;
            const inciScore = product ? decodeProductInci(product).toleranceScore : null;

            return (
              <div key={slot.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold text-xs flex items-center justify-center tabular-nums">
                      0{slot.stepNumber}
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">{slot.title}</h2>
                      <div className="text-[11px] text-slate-500">{slot.moment}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePickerSlot(activePickerSlot === slot.id ? null : slot.id);
                        setPickerSearch('');
                        setShowAllCatalogInPicker(false);
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors"
                    >
                      {activePickerSlot === slot.id ? 'Fermer la liste' : product ? 'Changer de soin' : 'Choisir un soin'}
                    </button>
                    {product && (
                      <button
                        type="button"
                        onClick={() => setSelectedBySlot(prev => {
                          const copy = { ...prev };
                          delete copy[slot.id];
                          return copy;
                        })}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                        title="Retirer cette étape"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {product ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      onClick={() => setSelectedProductForDetail(product)}
                      className="w-20 h-20 rounded-xl object-contain p-1 border border-slate-200 shrink-0 cursor-pointer bg-white"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{product.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.contenance}</span>
                        {inciScore !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">Tolérance INCI {inciScore}/100</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedProductForDetail(product)}
                        className="text-left text-sm font-bold text-slate-900 hover:text-blue-700 transition-colors line-clamp-1"
                      >
                        {product.name}
                      </button>
                      <p className="text-xs text-slate-600 leading-relaxed">{slot.tip}</p>
                      {hasWarning && safety?.findings[0] && (
                        <div className="flex items-start gap-1.5 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>{safety.findings[0].detail}</span>
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-base font-black text-slate-900">{product.price.toFixed(2)} €</div>
                      <div className="text-[11px] text-emerald-700 font-semibold">En stock</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span>Aucun soin sélectionné pour cette étape.</span>
                    <button
                      type="button"
                      onClick={() => setActivePickerSlot(slot.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> Ajouter un soin
                    </button>
                  </div>
                )}

                {/* Inline Product Picker for this Slot */}
                {activePickerSlot === slot.id && (
                  <div className="pt-3 border-t border-slate-200 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder="Rechercher un produit ou une marque..."
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAllCatalogInPicker(v => !v)}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl whitespace-nowrap"
                      >
                        {showAllCatalogInPicker ? 'Filtrer par étape' : 'Tout le catalogue'}
                      </button>
                    </div>

                    <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                      {pickerCandidates.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-500">
                          Aucun autre produit disponible dans cette sélection. Cliquez sur « Tout le catalogue » pour élargir.
                        </div>
                      ) : (
                        pickerCandidates.map(cand => {
                          const candSafety = analyzeProductSafety(cand, safetyProfile);
                          const candWarn = candSafety.findings.some(f => f.severity === 'warning');
                          return (
                            <button
                              key={cand.id}
                              type="button"
                              onClick={() => {
                                setSelectedBySlot(prev => ({ ...prev, [slot.id]: cand.id }));
                                setActivePickerSlot(null);
                              }}
                              className="w-full p-3 text-left hover:bg-blue-50/70 transition-colors flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={cand.image}
                                  alt={cand.name}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-lg object-contain p-0.5 bg-white border border-slate-200 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-900 truncate">{cand.name}</div>
                                  <div className="text-[11px] text-slate-500 truncate">
                                    {cand.brand} · {cand.contenance}
                                    {candWarn ? ' · Précaution selon profil' : ''}
                                  </div>
                                </div>
                              </div>
                              <span className="text-xs font-black text-blue-800 shrink-0 tabular-nums">
                                {cand.price.toFixed(2)} €
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Pack Price + Printable Protocol */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pack Summary Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 print:hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Votre Pack Routine</h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {selectedProducts.length} soin(s) sélectionné(s)
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  packUnlocked
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {packUnlocked ? 'Remise -5 % active' : `${Math.max(0, 3 - selectedProducts.length)} soin(s) manquant(s)`}
              </span>
            </div>

            <div className="space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>Total soins à l’unité</span>
                <span className="font-semibold text-slate-900">{rawSubtotal.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Remise Pack Routine (dès 3 soins)</span>
                <span>{packUnlocked ? `-${discountAmount.toFixed(2)} € (-5 %)` : '0.00 €'}</span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-slate-200">
                <span className="text-sm font-bold text-slate-900">Total Pack TTC</span>
                <span className="text-2xl font-black text-blue-800">{finalPackPrice.toFixed(2)} €</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={selectedProducts.length === 0}
                onClick={handleAddPackToCart}
                className="w-full py-3.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {packUnlocked
                    ? `Ajouter le pack au panier (${finalPackPrice.toFixed(2)} €)`
                    : 'Ajouter la sélection au panier'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimer protocole
                </button>
                <button
                  type="button"
                  onClick={handleResetRoutine}
                  className="py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser
                </button>
              </div>
            </div>
          </div>

          {/* Printable Morning / Evening Application Order */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="border-b border-slate-200 pb-3">
              <div className="text-xs text-slate-500">Protocole personnalisé Myrlan Parapharmacie</div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                <Sparkles className="w-4 h-4 text-blue-700" />
                <span>Ordre d’application Matin &amp; Soir</span>
              </h2>
            </div>

            {selectedProducts.length === 0 ? (
              <p className="text-xs text-slate-500">Sélectionnez au moins un soin pour afficher l’ordre d’application.</p>
            ) : (
              <div className="space-y-4 text-xs">
                {morningSteps.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-amber-600" /> Rituel du Matin
                    </div>
                    <ol className="space-y-2">
                      {morningSteps.map((item, idx) => (
                        <li key={`am-${item.product.id}`} className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
                          <span className="font-mono font-bold text-blue-700 shrink-0">{idx + 1}.</span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900">{item.product.name}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{item.slot.title} — {item.slot.tip}</div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {eveningSteps.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Moon className="w-4 h-4 text-indigo-700" /> Rituel du Soir
                    </div>
                    <ol className="space-y-2">
                      {eveningSteps.map((item, idx) => (
                        <li key={`pm-${item.product.id}`} className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
                          <span className="font-mono font-bold text-indigo-700 shrink-0">{idx + 1}.</span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900">{item.product.name}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{item.slot.title} — {item.slot.tip}</div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2 text-[11px] text-slate-600">
                  <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Astuce dermo-conseil : patientez 1 minute entre le sérum et la crème pour optimiser la pénétration des actifs sans pelucher.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
