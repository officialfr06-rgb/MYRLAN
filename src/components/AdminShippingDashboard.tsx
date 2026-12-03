import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Scale,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle,
  Zap,
  Calculator,
  Package,
  MapPin,
  Clock,
  Calendar,
  Copy,
  X,
  CreditCard,
  Store,
  Banknote
} from 'lucide-react';
import {
  ClickAndCollectScheduleConfig,
  DayOfWeekKey,
  DayOpeningHours,
  ShippingCarrier,
  ShippingConfig,
  ShippingWeightTier
} from '../types';
import {
  DEFAULT_CLICK_AND_COLLECT_SCHEDULE,
  DEFAULT_DRAGUIGNAN_POSTAL_CODES,
  DEFAULT_SHIPPING_CONFIG,
  WEEKDAY_ORDER,
  calculateAllCarrierQuotes,
  formatWeight,
  generateTimeSlotsForDay
} from '../utils/shipping';
import { authFetch } from '../utils/authToken';

interface AdminShippingDashboardProps {
  showToast: (msg: string) => void;
}

const CARRIER_ORDER: ShippingCarrier[] = [
  'colissimo',
  'chronopost',
  'mondial_relay',
  'click_and_collect'
];

export const AdminShippingDashboard: React.FC<AdminShippingDashboardProps> = ({ showToast }) => {
  const [config, setConfig] = useState<ShippingConfig>(DEFAULT_SHIPPING_CONFIG);
  const [selectedCarrier, setSelectedCarrier] = useState<ShippingCarrier>('colissimo');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Built-in live rate simulator state
  const [simItemsWeight, setSimItemsWeight] = useState<number>(350);
  const [simSubtotal, setSimSubtotal] = useState<number>(32.5);
  const [newClosedDate, setNewClosedDate] = useState<string>('');
  const [newAllowedCp, setNewAllowedCp] = useState<string>('');

  useEffect(() => {
    setLoading(true);
    authFetch('/api/admin/shipping')
      .then(r => r.json())
      .then(data => {
        if (data?.config?.carriers) {
          setConfig({
            ...data.config,
            clickAndCollectSchedule: data.config.clickAndCollectSchedule || DEFAULT_CLICK_AND_COLLECT_SCHEDULE
          });
        }
      })
      .catch(() => {
        showToast('Impossible de charger la configuration des frais de port.');
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const activeCarrierCfg = config.carriers[selectedCarrier];
  const schedule: ClickAndCollectScheduleConfig =
    config.clickAndCollectSchedule || DEFAULT_CLICK_AND_COLLECT_SCHEDULE;
  const paymentMethods = config.paymentMethods || { card: true, store_card: true, store_cash: true };

  const togglePaymentMethod = (key: 'card' | 'store_card' | 'store_cash', enabled: boolean) => {
    const next = { ...paymentMethods, [key]: enabled };
    if (!next.card && !next.store_card && !next.store_cash) {
      showToast('Au moins un moyen de paiement doit rester activé.');
      return;
    }
    setConfig(prev => ({
      ...prev,
      paymentMethods: next
    }));
  };

  const updateSchedule = (patch: Partial<ClickAndCollectScheduleConfig>) => {
    setConfig(prev => ({
      ...prev,
      clickAndCollectSchedule: {
        ...(prev.clickAndCollectSchedule || DEFAULT_CLICK_AND_COLLECT_SCHEDULE),
        ...patch
      }
    }));
  };

  const updateDayHours = (dayKey: DayOfWeekKey, patch: Partial<DayOpeningHours>) => {
    const current = config.clickAndCollectSchedule || DEFAULT_CLICK_AND_COLLECT_SCHEDULE;
    updateSchedule({
      weeklyHours: {
        ...current.weeklyHours,
        [dayKey]: {
          ...current.weeklyHours[dayKey],
          ...patch
        }
      }
    });
  };

  const handleCopyMondayToWeekdays = () => {
    const current = config.clickAndCollectSchedule || DEFAULT_CLICK_AND_COLLECT_SCHEDULE;
    const mon = current.weeklyHours['1'];
    updateSchedule({
      weeklyHours: {
        ...current.weeklyHours,
        '2': { ...mon },
        '3': { ...mon },
        '4': { ...mon },
        '5': { ...mon }
      }
    });
    showToast('Horaires du Lundi appliqués du Lundi au Vendredi.');
  };

  const handleAddClosedDate = () => {
    const clean = newClosedDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
    if (schedule.closedDates.includes(clean)) {
      setNewClosedDate('');
      return;
    }
    updateSchedule({
      closedDates: [...schedule.closedDates, clean].sort()
    });
    setNewClosedDate('');
  };

  const handleRemoveClosedDate = (dateStr: string) => {
    updateSchedule({
      closedDates: schedule.closedDates.filter(d => d !== dateStr)
    });
  };

  const allowedPostalCodesList =
    Array.isArray(schedule.allowedPostalCodes) && schedule.allowedPostalCodes.length > 0
      ? schedule.allowedPostalCodes
      : DEFAULT_DRAGUIGNAN_POSTAL_CODES;

  const handleAddAllowedCp = () => {
    const clean = newAllowedCp.replace(/[^0-9]/g, '').slice(0, 5);
    if (clean.length !== 5) {
      showToast('Veuillez saisir un code postal français valide à 5 chiffres.');
      return;
    }
    if (allowedPostalCodesList.includes(clean)) {
      setNewAllowedCp('');
      return;
    }
    updateSchedule({
      allowedPostalCodes: [...allowedPostalCodesList, clean].sort()
    });
    setNewAllowedCp('');
  };

  const handleRemoveAllowedCp = (cp: string) => {
    if (allowedPostalCodesList.length <= 1) {
      showToast('Au moins un code postal autorisé (ex: 83300) doit être conservé.');
      return;
    }
    updateSchedule({
      allowedPostalCodes: allowedPostalCodesList.filter(item => item !== cp)
    });
  };

  const handleResetSchedule = () => {
    updateSchedule(JSON.parse(JSON.stringify(DEFAULT_CLICK_AND_COLLECT_SCHEDULE)));
    showToast('Horaires Click & Collect par défaut restaurés (cliquez sur Enregistrer pour appliquer).');
  };

  const updateCarrierField = <K extends keyof ShippingConfig['carriers'][ShippingCarrier]>(
    carrierId: ShippingCarrier,
    field: K,
    value: ShippingConfig['carriers'][ShippingCarrier][K]
  ) => {
    setConfig(prev => ({
      ...prev,
      carriers: {
        ...prev.carriers,
        [carrierId]: {
          ...prev.carriers[carrierId],
          [field]: value
        }
      }
    }));
  };

  const handleUpdateTier = (
    carrierId: ShippingCarrier,
    index: number,
    patch: Partial<ShippingWeightTier>
  ) => {
    const nextTiers = config.carriers[carrierId].tiers.map((tier, idx) =>
      idx === index ? { ...tier, ...patch } : tier
    );
    updateCarrierField(carrierId, 'tiers', nextTiers);
  };

  const handleAddTier = (carrierId: ShippingCarrier) => {
    const existing = config.carriers[carrierId].tiers;
    const last = existing[existing.length - 1];
    const nextMax = last ? Math.min(30000, last.maxGrams + 1000) : 500;
    const nextPrice = last ? Number((last.price + 2).toFixed(2)) : 5.9;
    updateCarrierField(carrierId, 'tiers', [...existing, { maxGrams: nextMax, price: nextPrice }]);
  };

  const handleRemoveTier = (carrierId: ShippingCarrier, index: number) => {
    const existing = config.carriers[carrierId].tiers;
    if (existing.length <= 1) {
      showToast('Chaque transporteur doit conserver au moins une tranche de poids.');
      return;
    }
    updateCarrierField(
      carrierId,
      'tiers',
      existing.filter((_, idx) => idx !== index)
    );
  };

  const handleResetCarrierGrid = (carrierId: ShippingCarrier) => {
    const defaultGrid = DEFAULT_SHIPPING_CONFIG.carriers[carrierId];
    setConfig(prev => ({
      ...prev,
      carriers: {
        ...prev.carriers,
        [carrierId]: JSON.parse(JSON.stringify(defaultGrid))
      }
    }));
    showToast(`Grille par défaut ${defaultGrid.name} restaurée (cliquez sur Enregistrer pour appliquer).`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/shipping', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      const data = await res.json();
      if (res.ok && data.success && data.config) {
        setConfig(data.config);
        showToast('Grilles tarifaires et paramètres de poids enregistrés en temps réel.');
      } else {
        showToast(data.error || 'Erreur lors de la sauvegarde des tarifs.');
      }
    } catch {
      showToast('Erreur réseau lors de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const enabledCarriersCount = useMemo(
    () => CARRIER_ORDER.filter(id => config.carriers[id]?.enabled).length,
    [config]
  );

  const simulatedTotalWeight = Math.max(0, simItemsWeight) + (simItemsWeight > 0 ? config.packagingWeightGrams : 0);
  const simulatedQuotes = useMemo(
    () => calculateAllCarrierQuotes(simSubtotal, simulatedTotalWeight, config),
    [simSubtotal, simulatedTotalWeight, config]
  );

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
        Chargement des grilles Colissimo, Chronopost et Mondial Relay…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">
              Livraison par poids, Paiements &amp; Planning Click &amp; Collect
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Activez ou désactivez vos moyens de paiement, fixez vos prix par tranche de poids et définissez vos horaires Click &amp; Collect.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold rounded-lg inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Enregistrement...' : 'Enregistrer la configuration'}</span>
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-blue-600" /> Carton / Emballage (tare)
          </div>
          <div className="text-xl font-black text-slate-900">{formatWeight(config.packagingWeightGrams)}</div>
          <div className="text-[11px] text-slate-400">Ajouté automatiquement à chaque colis</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-blue-600" /> Colissimo Domicile
          </div>
          <div className="text-xl font-black text-slate-900">
            Dès {config.carriers.colissimo.tiers[0]?.price.toFixed(2)} €
          </div>
          <div className="text-[11px] text-slate-400">
            {config.carriers.colissimo.freeThreshold > 0
              ? `Offert dès ${config.carriers.colissimo.freeThreshold.toFixed(0)} €`
              : `${config.carriers.colissimo.tiers.length} tranches au poids`}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-600" /> Chronopost Express 24h
          </div>
          <div className="text-xl font-black text-slate-900">
            Dès {config.carriers.chronopost.tiers[0]?.price.toFixed(2)} €
          </div>
          <div className="text-[11px] text-slate-400">
            {config.carriers.chronopost.freeThreshold > 0
              ? `Offert dès ${config.carriers.chronopost.freeThreshold.toFixed(0)} €`
              : `${config.carriers.chronopost.tiers.length} tranches au poids`}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Expédition &amp; Modes actifs
          </div>
          <div className="text-xl font-black text-slate-900">{enabledCarriersCount} / 4 actifs</div>
          <div className="text-[11px] text-slate-400">Départ CP {config.originPostalCode} (Draguignan)</div>
        </div>
      </div>

      {/* Payment Methods Activation / Deactivation */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-700" />
            <h3 className="text-sm font-bold text-slate-900">Moyens de paiement acceptés au passage en caisse</h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            {[paymentMethods.card, paymentMethods.store_card, paymentMethods.store_cash].filter(Boolean).length} / 3 actifs
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            {
              key: 'card' as const,
              title: 'Carte bancaire en ligne',
              desc: 'Paiement immédiat sécurisé sur le site (livraison et Click & Collect).',
              icon: CreditCard,
              badge: 'En ligne'
            },
            {
              key: 'store_card' as const,
              title: 'Carte bancaire au magasin',
              desc: 'Règlement sur terminal TPE lors du retrait Click & Collect en boutique.',
              icon: Store,
              badge: 'Click & Collect'
            },
            {
              key: 'store_cash' as const,
              title: 'Espèces au magasin',
              desc: 'Règlement en espèces au comptoir lors du retrait Click & Collect.',
              icon: Banknote,
              badge: 'Click & Collect'
            }
          ].map(item => {
            const Icon = item.icon;
            const active = paymentMethods[item.key];
            return (
              <div
                key={item.key}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                  active ? 'bg-blue-50/40 border-blue-200' : 'bg-slate-50/80 border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-500'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {item.badge}
                      </span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => togglePaymentMethod(item.key, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-300 rounded-full peer peer-checked:bg-emerald-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"></div>
                  </label>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{item.desc}</p>
                <div className="text-[11px] font-bold">
                  {active ? (
                    <span className="text-emerald-700">● Activé pour les clients</span>
                  ) : (
                    <span className="text-slate-400">○ Désactivé (masqué au paiement)</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500">
          Cliquez sur <strong>Enregistrer la configuration</strong> en haut à droite pour appliquer immédiatement vos choix sur la boutique et bloquer côté serveur tout moyen désactivé.
        </p>
      </div>

      {/* General Weight & Origin Settings */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Scale className="w-4 h-4 text-blue-700" />
          <h3 className="text-sm font-bold text-slate-900">Paramètres généraux de pesée</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Code postal d’expédition</label>
            <input
              type="text"
              value={config.originPostalCode}
              onChange={(e) =>
                setConfig(prev => ({
                  ...prev,
                  originPostalCode: e.target.value.replace(/[^0-9]/g, '').slice(0, 5)
                }))
              }
              placeholder="83300"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <p className="text-[10px] text-slate-400 mt-1">Ex: 83300 (Draguignan)</p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Poids emballage / carton (g)</label>
            <input
              type="number"
              min="0"
              max="5000"
              step="10"
              value={config.packagingWeightGrams}
              onChange={(e) =>
                setConfig(prev => ({
                  ...prev,
                  packagingWeightGrams: Math.max(0, parseInt(e.target.value, 10) || 0)
                }))
              }
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <p className="text-[10px] text-slate-400 mt-1">Carton + calage bulles (ex: 120 g)</p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Poids par défaut (g)</label>
            <input
              type="number"
              min="10"
              max="30000"
              step="10"
              value={config.defaultProductWeightGrams}
              onChange={(e) =>
                setConfig(prev => ({
                  ...prev,
                  defaultProductWeightGrams: Math.max(10, parseInt(e.target.value, 10) || 200)
                }))
              }
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <p className="text-[10px] text-slate-400 mt-1">Secours si un article n’a pas de poids</p>
          </div>
        </div>
      </div>

      {/* Carrier Weight Bracket Editor + Live Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Carrier Tabs & Bracket Table */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Carrier Selector Tabs */}
          <div className="border-b border-slate-200 bg-slate-50/70 px-4 pt-3 flex flex-wrap gap-1.5">
            {CARRIER_ORDER.map(cid => {
              const c = config.carriers[cid];
              const isActive = selectedCarrier === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setSelectedCarrier(cid)}
                  className={`px-3.5 py-2 rounded-t-lg text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-2 ${
                    isActive
                      ? 'border-blue-700 text-blue-800 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${c.enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
                  />
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Carrier Settings */}
          <div className="p-5 space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeCarrierCfg.enabled}
                    onChange={(e) =>
                      updateCarrierField(selectedCarrier, 'enabled', e.target.checked)
                    }
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-300 rounded-full peer peer-checked:bg-emerald-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"></div>
                </label>
                <div>
                  <div className="font-bold text-sm text-slate-900">{activeCarrierCfg.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {activeCarrierCfg.enabled
                      ? 'Affiché et sélectionnable dans le checkout client'
                      : 'Masqué dans le checkout client'}
                  </div>
                </div>
              </div>

              {selectedCarrier !== 'click_and_collect' && (
                <button
                  type="button"
                  onClick={() => handleResetCarrierGrid(selectedCarrier)}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tarifs publics par défaut</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nom affiché client</label>
                <input
                  type="text"
                  value={activeCarrierCfg.name}
                  onChange={(e) => updateCarrierField(selectedCarrier, 'name', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Délai annoncé</label>
                <input
                  type="text"
                  value={activeCarrierCfg.delayLabel}
                  onChange={(e) =>
                    updateCarrierField(selectedCarrier, 'delayLabel', e.target.value)
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
              {selectedCarrier !== 'click_and_collect' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Livraison offerte dès (€)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={activeCarrierCfg.freeThreshold}
                    onChange={(e) =>
                      updateCarrierField(
                        selectedCarrier,
                        'freeThreshold',
                        Math.max(0, parseFloat(e.target.value) || 0)
                      )
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Mettre <strong>0</strong> pour toujours facturer au poids
                  </p>
                </div>
              )}
            </div>

            {selectedCarrier === 'click_and_collect' ? (
              <div className="space-y-5">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      Le retrait Click &amp; Collect en boutique à Draguignan est toujours gratuit (0,00 €). Le client choisit obligatoirement un créneau selon vos horaires ci-dessous.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetSchedule}
                    className="px-2.5 py-1 bg-white border border-emerald-200 hover:bg-emerald-100 text-emerald-900 font-semibold rounded-lg inline-flex items-center gap-1 text-[11px]"
                  >
                    <RotateCcw className="w-3 h-3" /> Horaires par défaut
                  </button>
                </div>

                {/* Slot & Capacity Parameters */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-700" />
                    <span>Paramètres des créneaux Click &amp; Collect</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Durée d’un créneau</label>
                      <select
                        value={schedule.slotDurationMinutes}
                        onChange={(e) =>
                          updateSchedule({ slotDurationMinutes: Number(e.target.value) === 60 ? 60 : 30 })
                        }
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white font-semibold"
                      >
                        <option value={30}>30 minutes</option>
                        <option value={60}>1 heure (60 min)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Délai de préparation (min)</label>
                      <input
                        type="number"
                        min="0"
                        max="1440"
                        step="15"
                        value={schedule.preparationMinutes}
                        onChange={(e) =>
                          updateSchedule({
                            preparationMinutes: Math.min(1440, Math.max(0, parseInt(e.target.value, 10) || 0))
                          })
                        }
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white font-mono"
                      />
                      <p className="text-[10px] text-slate-400 mt-0.5">Ex: 120 min = prêt sous 2h</p>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Horizon planning (jours)</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        step="1"
                        value={schedule.maxAdvanceDays}
                        onChange={(e) =>
                          updateSchedule({
                            maxAdvanceDays: Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 14))
                          })
                        }
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white font-mono"
                      />
                      <p className="text-[10px] text-slate-400 mt-0.5">Jours ouverts au client</p>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Max commandes / créneau</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={schedule.maxOrdersPerSlot}
                        onChange={(e) =>
                          updateSchedule({
                            maxOrdersPerSlot: Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0))
                          })
                        }
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white font-mono"
                      />
                      <p className="text-[10px] text-slate-400 mt-0.5">0 = capacité illimitée</p>
                    </div>
                  </div>
                </div>

                {/* Weekly Opening Hours Table */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-blue-700" />
                        <span>Horaires d’ouverture de la boutique</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Les créneaux proposés au client à la caisse sont générés automatiquement à partir de ces horaires.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyMondayToWeekdays}
                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg inline-flex items-center gap-1.5 text-[11px]"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copier Lundi → Lun–Ven
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                    {WEEKDAY_ORDER.map(({ key, label }) => {
                      const dh = schedule.weeklyHours[key];
                      const slotCount = generateTimeSlotsForDay(dh, schedule.slotDurationMinutes).length;
                      return (
                        <div
                          key={key}
                          className={`p-3 flex flex-col gap-2.5 ${dh.enabled ? 'bg-white' : 'bg-slate-50/70'}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex items-center gap-2.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={dh.enabled}
                                onChange={(e) => updateDayHours(key, { enabled: e.target.checked })}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                              />
                              <span className={`font-bold text-xs w-20 ${dh.enabled ? 'text-slate-900' : 'text-slate-400'}`}>
                                {label}
                              </span>
                            </label>

                            <div className="flex items-center gap-3">
                              {dh.enabled && (
                                <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={dh.hasAfternoon}
                                    onChange={(e) => updateDayHours(key, { hasAfternoon: e.target.checked })}
                                    className="w-3.5 h-3.5 text-blue-600 rounded"
                                  />
                                  <span>Pause déjeuner (2 plages)</span>
                                </label>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border tabular-nums ${
                                  dh.enabled && slotCount > 0
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                              >
                                {dh.enabled ? `${slotCount} créneau${slotCount > 1 ? 'x' : ''}` : 'Fermé'}
                              </span>
                            </div>
                          </div>

                          {dh.enabled && (
                            <div className="flex flex-wrap items-center gap-3 pl-6 text-[11px]">
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-500 font-semibold">
                                  {dh.hasAfternoon ? 'Matin :' : 'Journée :'}
                                </span>
                                <input
                                  type="time"
                                  value={dh.morningOpen}
                                  onChange={(e) => updateDayHours(key, { morningOpen: e.target.value })}
                                  className="px-2 py-1 border border-slate-200 rounded-lg font-mono bg-white text-slate-900"
                                />
                                <span className="text-slate-400">à</span>
                                <input
                                  type="time"
                                  value={dh.morningClose}
                                  onChange={(e) => updateDayHours(key, { morningClose: e.target.value })}
                                  className="px-2 py-1 border border-slate-200 rounded-lg font-mono bg-white text-slate-900"
                                />
                              </div>

                              {dh.hasAfternoon && (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-slate-500 font-semibold">Après-midi :</span>
                                  <input
                                    type="time"
                                    value={dh.afternoonOpen}
                                    onChange={(e) => updateDayHours(key, { afternoonOpen: e.target.value })}
                                    className="px-2 py-1 border border-slate-200 rounded-lg font-mono bg-white text-slate-900"
                                  />
                                  <span className="text-slate-400">à</span>
                                  <input
                                    type="time"
                                    value={dh.afternoonClose}
                                    onChange={(e) => updateDayHours(key, { afternoonClose: e.target.value })}
                                    className="px-2 py-1 border border-slate-200 rounded-lg font-mono bg-white text-slate-900"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Exceptional Closed Dates */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div>
                    <div className="font-bold text-slate-900">Jours de fermeture exceptionnelle (fériés / congés)</div>
                    <p className="text-[11px] text-slate-500">
                      Aucun créneau Click &amp; Collect ne sera proposé sur ces dates.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={newClosedDate}
                      onChange={(e) => setNewClosedDate(e.target.value)}
                      className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddClosedDate}
                      disabled={!newClosedDate}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-blue-800 disabled:opacity-40 text-white font-semibold rounded-lg inline-flex items-center gap-1.5 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Bloquer cette date
                    </button>
                  </div>
                  {schedule.closedDates.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {schedule.closedDates.map(dateStr => (
                        <span
                          key={dateStr}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-mono text-[11px] font-semibold"
                        >
                          {dateStr}
                          <button
                            type="button"
                            onClick={() => handleRemoveClosedDate(dateStr)}
                            className="hover:text-rose-950"
                            title="Retirer cette date"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Local Zone Restriction (Draguignan & Alentours) */}
                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-blue-700" />
                        <span>Zone géographique autorisée (Draguignan &amp; alentours uniquement)</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Seuls les clients dont le code postal appartient à cette liste peuvent commander en Click &amp; Collect.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-800 text-[10px] font-bold tabular-nums">
                      {allowedPostalCodesList.length} codes postaux
                    </span>
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer bg-white p-2.5 rounded-lg border border-blue-100">
                    <input
                      type="checkbox"
                      checked={schedule.requirePresenceConfirmation !== false}
                      onChange={(e) => updateSchedule({ requirePresenceConfirmation: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-[11px] font-bold text-slate-800">
                      Exiger la confirmation obligatoire de présence à Draguignan / alentours à la caisse
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={newAllowedCp}
                      onChange={(e) => setNewAllowedCp(e.target.value.replace(/[^0-9]/g, '').slice(0, 5))}
                      placeholder="Ajouter un CP (ex: 83300)"
                      className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white font-mono text-xs w-48"
                    />
                    <button
                      type="button"
                      onClick={handleAddAllowedCp}
                      disabled={newAllowedCp.length !== 5}
                      className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white font-semibold rounded-lg inline-flex items-center gap-1.5 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Ajouter le code postal
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {allowedPostalCodesList.map(cp => (
                      <span
                        key={cp}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-blue-200 text-blue-900 font-mono text-[11px] font-bold"
                      >
                        {cp}
                        <button
                          type="button"
                          onClick={() => handleRemoveAllowedCp(cp)}
                          className="text-slate-400 hover:text-rose-600"
                          title={`Retirer ${cp}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">Tranches de poids &amp; Prix TTC manuels</h4>
                    <p className="text-[11px] text-slate-500">
                      Modifiez chaque prix selon vos tarifs au guichet ou en ligne. Les tranches sont triées automatiquement à l’enregistrement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddTier(selectedCarrier)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-blue-800 text-white font-semibold rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter une tranche
                  </button>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                      <tr>
                        <th className="py-2.5 px-4">Poids maximum du colis (g)</th>
                        <th className="py-2.5 px-4">Équivalent</th>
                        <th className="py-2.5 px-4">Tarif TTC (€)</th>
                        <th className="py-2.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeCarrierCfg.tiers.map((tier, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-400">≤</span>
                              <input
                                type="number"
                                min="1"
                                max="30000"
                                step="50"
                                value={tier.maxGrams}
                                onChange={(e) =>
                                  handleUpdateTier(selectedCarrier, idx, {
                                    maxGrams: Math.max(1, parseInt(e.target.value, 10) || 1)
                                  })
                                }
                                className="w-28 px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono bg-white"
                              />
                              <span className="text-slate-500">g</span>
                            </div>
                          </td>
                          <td className="py-2 px-4 font-mono text-slate-600">
                            {formatWeight(tier.maxGrams)}
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                max="500"
                                step="0.05"
                                value={tier.price}
                                onChange={(e) =>
                                  handleUpdateTier(selectedCarrier, idx, {
                                    price: Math.max(0, parseFloat(e.target.value) || 0)
                                  })
                                }
                                className="w-24 px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono font-bold text-slate-900 bg-white"
                              />
                              <span className="text-slate-500">€</span>
                            </div>
                          </td>
                          <td className="py-2 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveTier(selectedCarrier, idx)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200"
                              title="Supprimer cette tranche"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Shipping Rate Simulator */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Calculator className="w-4 h-4 text-blue-700" />
            <h3 className="text-sm font-bold text-slate-900">Simulateur en direct</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Poids total des articles (g)
              </label>
              <input
                type="number"
                min="0"
                max="30000"
                step="50"
                value={simItemsWeight}
                onChange={(e) => setSimItemsWeight(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Montant du panier (€)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={simSubtotal}
                onChange={(e) => setSimSubtotal(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between tabular-nums">
              <span className="text-slate-600">
                Poids colis (articles + {config.packagingWeightGrams} g carton)
              </span>
              <span className="font-mono font-black text-slate-900">
                {formatWeight(simulatedTotalWeight)}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 tabular-nums">
            {simulatedQuotes.map(q => (
              <div
                key={q.carrier}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  q.enabled ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100 opacity-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{q.name}</div>
                  <div className="text-[10px] text-slate-500">
                    {q.enabled ? q.tierLabel : 'Désactivé'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-black text-sm text-blue-800">
                    {q.price === 0 ? 'Gratuit' : `${q.price.toFixed(2)} €`}
                  </div>
                  {q.isFree && q.basePrice > 0 && (
                    <div className="text-[10px] text-emerald-700 line-through">
                      {q.basePrice.toFixed(2)} €
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
