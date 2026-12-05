import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X, ShieldCheck, Lock, CheckCircle, Building, Printer, MapPin, AlertTriangle, Scale, Truck, Calendar, Clock, Store, CreditCard, Banknote, FileText, UserPlus, LogIn
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { authFetch } from '../utils/authToken';
import { StripeCardBox, StripeCardBoxHandle } from './StripeCardBox';
import {
  PaymentMethod,
  ShippingCarrier,
  ShippingAddress,
  Order,
  ShippingQuoteOption,
  ClickCollectDaySlots,
  ClickCollectPickupSlot
} from '../types';
import {
  DEFAULT_DRAGUIGNAN_POSTAL_CODES,
  calculateAllCarrierQuotes,
  calculateCartWeightGrams,
  formatPickupSlotSummary,
  formatWeight,
  getPaymentMethodLabel,
  getProductEffectiveWeightGrams,
  isOrderInvoiceReady,
  isPostalCodeInDraguignanZone,
  normalizePostalCode5
} from '../utils/shipping';
import {
  formatVariantInlineLabel,
  getCartLineKey,
  getEffectiveProductPrice
} from '../utils/productVariants';

export const CheckoutModal: React.FC = () => {
  const {
    cart, isCheckoutOpen, setIsCheckoutOpen, createOrder, userProfile,
    appliedPromo, navigate, showToast, shippingConfig, currentUser, openAccountModal
  } = useShop();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: userProfile.name || '',
    email: userProfile.email || '',
    phone: userProfile.phone || '',
    address: '',
    city: '',
    postalCode: '',
    country: 'France',
    isCompany: false,
    companyName: '',
    vatNumber: ''
  });

  useEffect(() => {
    const savedList = userProfile.savedAddresses || [];
    const defaultAddr = savedList.find(a => a.isDefault) || savedList[0];
    setAddress(prev => ({
      ...prev,
      fullName: defaultAddr?.fullName || userProfile.name || prev.fullName,
      email: userProfile.email || prev.email,
      phone: defaultAddr?.phone || userProfile.phone || prev.phone,
      address: defaultAddr?.address || prev.address,
      city: defaultAddr?.city || prev.city,
      postalCode: defaultAddr?.postalCode || prev.postalCode,
      country: defaultAddr?.country || prev.country || 'France'
    }));
  }, [userProfile, isCheckoutOpen]);

  const [carrier, setCarrier] = useState<ShippingCarrier>('colissimo');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const stripeCardRef = useRef<StripeCardBoxHandle | null>(null);
  const [stripeConfig, setStripeConfig] = useState<{
    loaded: boolean;
    stripeEnabled: boolean;
    publishableKey: string;
    mode: 'live' | 'test' | 'unconfigured';
    misconfigured: boolean;
  }>({
    loaded: false,
    stripeEnabled: false,
    publishableKey: '',
    mode: 'unconfigured',
    misconfigured: false
  });
  const [stripeCardComplete, setStripeCardComplete] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [honeypotWebsite, setHoneypotWebsite] = useState('');

  useEffect(() => {
    if (!isCheckoutOpen) return;
    let active = true;
    fetch('/api/payments/config')
      .then(r => r.json())
      .then(data => {
        if (!active) return;
        setStripeConfig({
          loaded: true,
          stripeEnabled: Boolean(data?.stripeEnabled && data?.publishableKey),
          publishableKey: String(data?.publishableKey || ''),
          mode: data?.mode === 'live' || data?.mode === 'test' ? data.mode : 'unconfigured',
          misconfigured: Boolean(data?.misconfigured)
        });
      })
      .catch(() => {
        if (!active) return;
        setStripeConfig(prev => ({ ...prev, loaded: true }));
      });
    return () => {
      active = false;
    };
  }, [isCheckoutOpen]);

  useEffect(() => {
    if (!isCheckoutOpen || step !== 2 || paymentMethod !== 'card') {
      setStripeCardComplete(false);
    }
  }, [isCheckoutOpen, step, paymentMethod]);
  const [serverQuotes, setServerQuotes] = useState<ShippingQuoteOption[] | null>(null);
  const [serverWeightInfo, setServerWeightInfo] = useState<{
    itemsWeightGrams: number;
    packagingWeightGrams: number;
    totalWeightGrams: number;
    weightValid?: boolean;
  } | null>(null);
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  // Click & Collect live schedule & local presence state
  const [pickupDays, setPickupDays] = useState<ClickCollectDaySlots[]>([]);
  const [pickupStoreAddress, setPickupStoreAddress] = useState('6 boulevard Général Leclerc, 83300 Draguignan');
  const [pickupPrepMinutes, setPickupPrepMinutes] = useState<number>(120);
  const [allowedClickCollectPostalCodes, setAllowedClickCollectPostalCodes] = useState<string[]>(DEFAULT_DRAGUIGNAN_POSTAL_CODES);
  const [requirePresenceConfirmation, setRequirePresenceConfirmation] = useState<boolean>(true);
  const [clickCollectPresenceConfirmed, setClickCollectPresenceConfirmed] = useState<boolean>(false);
  const [loadingPickupSlots, setLoadingPickupSlots] = useState(false);
  const [selectedPickupDate, setSelectedPickupDate] = useState<string>('');
  const [selectedPickupSlot, setSelectedPickupSlot] = useState<ClickCollectPickupSlot | null>(null);

  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + getEffectiveProductPrice(item.product, item.selectedVariant) * item.quantity, 0),
    [cart]
  );

  const localWeightInfo = useMemo(
    () => calculateCartWeightGrams(cart, shippingConfig),
    [cart, shippingConfig]
  );

  const localQuotes = useMemo(
    () => calculateAllCarrierQuotes(subtotal, localWeightInfo.totalWeightGrams, shippingConfig),
    [subtotal, localWeightInfo.totalWeightGrams, shippingConfig]
  );

  // Fetch authoritative server weight & shipping quotes
  useEffect(() => {
    if (!isCheckoutOpen || cart.length === 0) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoadingQuotes(true);
      fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          items: cart.map(item => ({ productId: item.product.id, quantity: item.quantity })),
          postalCode: address.postalCode,
          country: address.country
        })
      })
        .then(r => r.json())
        .then(data => {
          if (data?.success && Array.isArray(data.quotes)) {
            setServerQuotes(data.quotes);
            setServerWeightInfo({
              itemsWeightGrams: Number(data.itemsWeightGrams || 0),
              packagingWeightGrams: Number(data.packagingWeightGrams || 0),
              totalWeightGrams: Number(data.totalWeightGrams || 0),
              weightValid: data.weightValid !== false
            });
          }
        })
        .catch(() => {})
        .finally(() => setLoadingQuotes(false));
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isCheckoutOpen, cart, address.postalCode, address.country, shippingConfig]);

  const effectiveQuotes = useMemo(() => {
    const list = serverQuotes && serverQuotes.length > 0 ? serverQuotes : localQuotes;
    const enabled = list.filter(q => q.enabled);
    return enabled.length > 0 ? enabled : list;
  }, [serverQuotes, localQuotes]);

  // Keep selected carrier valid if admin disabled a carrier
  useEffect(() => {
    if (effectiveQuotes.length > 0 && !effectiveQuotes.some(q => q.carrier === carrier)) {
      setCarrier(effectiveQuotes[0].carrier);
    }
  }, [effectiveQuotes, carrier]);

  const paymentConfig = useMemo(
    () => shippingConfig.paymentMethods || { card: true, store_card: true, store_cash: true },
    [shippingConfig.paymentMethods]
  );

  const availablePaymentOptions = useMemo(() => {
    const allOptions = carrier === 'click_and_collect'
      ? [
          {
            id: 'card' as PaymentMethod,
            enabled: paymentConfig.card,
            name: 'Carte bancaire en ligne',
            desc: 'Paiement immédiat sécurisé sur le site',
            badge: 'Payé en ligne',
            icon: CreditCard
          },
          {
            id: 'store_card' as PaymentMethod,
            enabled: paymentConfig.store_card,
            name: 'Carte bancaire au magasin',
            desc: 'Réglez par CB (TPE) lors du retrait en boutique',
            badge: 'Sur place • CB',
            icon: Store
          },
          {
            id: 'store_cash' as PaymentMethod,
            enabled: paymentConfig.store_cash,
            name: 'Espèces au magasin',
            desc: 'Réglez en espèces au comptoir lors du retrait',
            badge: 'Sur place • Espèces',
            icon: Banknote
          }
        ]
      : [
          {
            id: 'card' as PaymentMethod,
            enabled: paymentConfig.card,
            name: 'Carte bancaire en ligne',
            desc: 'Paiement immédiat sécurisé par carte bancaire',
            badge: 'Payé en ligne',
            icon: CreditCard
          }
        ];
    return allOptions.filter(o => o.enabled);
  }, [carrier, paymentConfig]);

  // Keep selected payment method valid when carrier or admin payment settings change
  useEffect(() => {
    if (availablePaymentOptions.length > 0 && !availablePaymentOptions.some(o => o.id === paymentMethod)) {
      setPaymentMethod(availablePaymentOptions[0].id);
    }
  }, [availablePaymentOptions, paymentMethod]);

  // Fetch Click & Collect schedule defined by admin opening hours whenever selected
  useEffect(() => {
    if (!isCheckoutOpen || carrier !== 'click_and_collect') return;
    const controller = new AbortController();
    setLoadingPickupSlots(true);
    fetch('/api/shipping/click-and-collect/slots', { signal: controller.signal })
      .then(r => r.json())
      .then(data => {
        if (data?.success && Array.isArray(data.days)) {
          const days: ClickCollectDaySlots[] = data.days;
          setPickupDays(days);
          if (data.storeAddress) setPickupStoreAddress(data.storeAddress);
          if (typeof data.schedule?.preparationMinutes === 'number') {
            setPickupPrepMinutes(data.schedule.preparationMinutes);
          }
          if (Array.isArray(data.schedule?.allowedPostalCodes) && data.schedule.allowedPostalCodes.length > 0) {
            setAllowedClickCollectPostalCodes(data.schedule.allowedPostalCodes);
          }
          if (typeof data.schedule?.requirePresenceConfirmation === 'boolean') {
            setRequirePresenceConfirmation(data.schedule.requirePresenceConfirmation);
          }

          // Keep currently selected slot only if it's still valid & available
          setSelectedPickupSlot(prev => {
            if (!prev) return null;
            const d = days.find(day => day.date === prev.date);
            const s = d?.slots.find(sl => sl.timeSlot === prev.timeSlot && sl.available);
            return d && s ? prev : null;
          });

          // Default active day tab to first day with available slots
          setSelectedPickupDate(prev => {
            if (prev && days.some(d => d.date === prev)) return prev;
            const firstAvailable = days.find(d => d.isOpen && d.slots.some(s => s.available));
            return firstAvailable?.date || days[0]?.date || '';
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPickupSlots(false));

    return () => controller.abort();
  }, [isCheckoutOpen, carrier, shippingConfig]);

  if (!isCheckoutOpen) return null;

  if (!currentUser) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between px-6 py-4 bg-blue-900 text-white">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-sky-300" />
              <h2 className="font-bold text-lg">Espace client requis</h2>
            </div>
            <button
              onClick={() => setIsCheckoutOpen(false)}
              className="p-2 text-blue-200 hover:text-white rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6 sm:p-8 space-y-5 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <UserPlus className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-extrabold text-slate-900">
                Créez votre espace client avant de commander
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pour passer votre commande, suivre votre expédition ou votre retrait Click &amp; Collect et accéder à vos factures, un espace client est obligatoire.
              </p>
            </div>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsCheckoutOpen(false);
                  openAccountModal({ mode: 'register', continueToCheckout: true });
                }}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" /> Créer mon espace client
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCheckoutOpen(false);
                  openAccountModal({ mode: 'login', continueToCheckout: true });
                }}
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" /> J’ai déjà un compte (Connexion)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const weightInfo = serverWeightInfo || { ...localWeightInfo, weightValid: localWeightInfo.totalWeightGrams > 0 };
  const activeQuote =
    effectiveQuotes.find(q => q.carrier === carrier) || effectiveQuotes[0];

  const isWeightCalculated = Boolean(
    !loadingQuotes &&
    weightInfo.totalWeightGrams > 0 &&
    weightInfo.weightValid !== false
  );
  const exceedsCarrierMaxWeight = Boolean(
    carrier !== 'click_and_collect' && activeQuote?.exceedsMaxWeight
  );
  const weightBlockingReason = !isWeightCalculated
    ? loadingQuotes
      ? 'Calcul obligatoire du poids du colis en cours…'
      : 'Le calcul du poids du colis est obligatoire avant de passer au paiement.'
    : exceedsCarrierMaxWeight
      ? `Le poids total du colis (${formatWeight(weightInfo.totalWeightGrams)}) dépasse la limite maximale autorisée par ${activeQuote?.name || 'ce transporteur'} (30 kg). Choisissez le Click & Collect ou répartissez la commande.`
      : '';

  const isClickCollect = carrier === 'click_and_collect';
  const effectiveAllowedPostalCodes =
    shippingConfig.clickAndCollectSchedule?.allowedPostalCodes?.length
      ? shippingConfig.clickAndCollectSchedule.allowedPostalCodes
      : allowedClickCollectPostalCodes;
  const normalizedClientPostal = normalizePostalCode5(address.postalCode);
  const isCountryFrance = !address.country || address.country.trim().toLowerCase() === 'france';
  const hasEnteredPostalCode = normalizedClientPostal.length === 5;
  const isClientInDraguignanZone = isPostalCodeInDraguignanZone(
    address.postalCode,
    effectiveAllowedPostalCodes,
    address.country
  );
  const isExplicitlyOutOfZone = isClickCollect && (!isCountryFrance || (hasEnteredPostalCode && !isClientInDraguignanZone));
  const fallbackDeliveryCarrier = effectiveQuotes.find(q => q.carrier !== 'click_and_collect' && q.enabled)?.carrier || 'colissimo';

  const activePickupDay = pickupDays.find(d => d.date === selectedPickupDate) || pickupDays[0] || null;
  const morningPickupSlots = activePickupDay ? activePickupDay.slots.filter(s => s.period === 'morning') : [];
  const afternoonPickupSlots = activePickupDay ? activePickupDay.slots.filter(s => s.period === 'afternoon') : [];

  const clickCollectBlockingReason = !isClickCollect
    ? ''
    : !isCountryFrance
      ? 'Le Click & Collect est disponible uniquement en France, pour Draguignan et ses alentours. Veuillez choisir une livraison Colissimo, Chronopost ou Mondial Relay.'
      : !hasEnteredPostalCode
        ? 'Saisissez votre code postal (Draguignan et ses alentours, ex : 83300) pour vérifier votre éligibilité au Click & Collect.'
        : !isClientInDraguignanZone
          ? `Le code postal ${normalizedClientPostal} est en dehors de la zone Draguignan & alentours. Le Click & Collect n’est pas disponible pour cette adresse : choisissez Colissimo, Chronopost ou Mondial Relay.`
          : requirePresenceConfirmation && !clickCollectPresenceConfirmed
            ? 'Veuillez cocher la confirmation obligatoire attestant que vous êtes présent(e) à Draguignan ou dans ses alentours.'
            : !selectedPickupSlot
              ? 'Veuillez choisir un jour et un créneau horaire dans le planning Click & Collect avant de continuer.'
              : '';
  const stepBlockingReason = weightBlockingReason || clickCollectBlockingReason;

  const discount = appliedPromo && subtotal >= appliedPromo.minOrder
    ? (subtotal * appliedPromo.discountPercent) / 100
    : 0;
  const shippingFee = activeQuote ? activeQuote.price : 0;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const handleCompleteOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    if (stepBlockingReason) {
      setCheckoutError(stepBlockingReason);
      return;
    }

    if (paymentMethod === 'card') {
      if (!stripeConfig.loaded) {
        setCheckoutError('Chargement de la passerelle de paiement sécurisée Stripe en cours...');
        return;
      }
      if (!stripeConfig.stripeEnabled || !stripeConfig.publishableKey) {
        setCheckoutError('Le paiement par carte bancaire Stripe n’est pas encore activé sur le serveur.');
        return;
      }
      if (!stripeCardRef.current) {
        setCheckoutError('Le champ de carte bancaire sécurisé n’est pas prêt. Veuillez patienter un instant.');
        return;
      }
    }

    setIsProcessing(true);

    try {
      let verifiedStripePaymentIntentId: string | undefined;

      if (paymentMethod === 'card') {
        const piRes = await authFetch('/api/create-payment-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart,
            shippingAddress: address,
            paymentMethod: 'card',
            carrier,
            promoCode: appliedPromo?.code,
            ...(isClickCollect && selectedPickupSlot ? { pickupSlot: selectedPickupSlot } : {}),
            ...(isClickCollect ? { clickCollectPresenceConfirmed } : {})
          })
        });
        const piData = await piRes.json().catch(() => ({}));
        if (!piRes.ok || !piData?.success || !piData?.clientSecret) {
          throw new Error(piData?.error || 'Impossible d’initialiser le paiement sécurisé Stripe.');
        }

        const countryIsoMap: Record<string, string> = {
          France: 'FR',
          Belgique: 'BE',
          Suisse: 'CH',
          Luxembourg: 'LU',
          Canada: 'CA'
        };

        const confirmResult = await stripeCardRef.current!.confirmCardPayment(
          String(piData.clientSecret),
          {
            name: address.fullName || undefined,
            email: address.email || undefined,
            phone: address.phone || undefined,
            address: {
              line1: address.address || undefined,
              city: address.city || undefined,
              postal_code: address.postalCode || undefined,
              country: countryIsoMap[address.country] || 'FR'
            }
          }
        );

        if (confirmResult.error || !confirmResult.paymentIntentId) {
          throw new Error(confirmResult.error || 'Le paiement par carte bancaire a été refusé.');
        }
        verifiedStripePaymentIntentId = confirmResult.paymentIntentId;
      }

      const newOrd = await createOrder(
        address,
        paymentMethod,
        carrier,
        appliedPromo?.code,
        honeypotWebsite,
        isClickCollect && selectedPickupSlot ? selectedPickupSlot : undefined,
        isClickCollect ? clickCollectPresenceConfirmed : undefined,
        verifiedStripePaymentIntentId
      );
      setCompletedOrder(newOrd);
      setStep(3);
    } catch (err: any) {
      const msg = err?.message || 'Impossible de valider cette commande.';
      setCheckoutError(msg);
      showToast(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const savedAddresses = userProfile.savedAddresses || [];

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setStep(1);
    setCompletedOrder(null);
    setCheckoutError('');
    setClickCollectPresenceConfirmed(false);
    setSelectedPickupSlot(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-blue-900 text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-sky-300" />
            <h2 className="font-bold text-lg">Paiement Sécurisé Myrlan</h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-blue-200 hover:text-white rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Steps indicator */}
        {step < 3 && (
          <div className="flex border-b border-gray-100 bg-gray-50 px-6 py-3 text-xs font-bold text-gray-500">
            <div className={`flex items-center gap-2 ${step >= 1 ? 'text-blue-700' : ''}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}>1</span>
              <span>{isClickCollect ? 'Coordonnées & Facturation' : 'Coordonnées & Livraison'}</span>
            </div>
            <span className="mx-4 text-gray-300">›</span>
            <div className={`flex items-center gap-2 ${step >= 2 ? 'text-blue-700' : ''}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}>2</span>
              <span>Mode de Paiement</span>
            </div>
          </div>
        )}

        <div className="p-6 sm:p-8 max-h-[80vh] overflow-y-auto">

          {step === 1 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (stepBlockingReason) {
                  setCheckoutError(stepBlockingReason);
                  return;
                }
                setCheckoutError('');
                setStep(2);
              }}
              className="space-y-6"
            >

              {/* Mandatory Parcel Weight Calculation Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>Calcul obligatoire du poids du colis</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      isWeightCalculated && !exceedsCarrierMaxWeight
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {loadingQuotes
                      ? 'Calcul en cours...'
                      : isWeightCalculated && !exceedsCarrierMaxWeight
                        ? 'Poids validé'
                        : 'Vérification requise'}
                  </span>
                </div>

                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1 tabular-nums">
                  {cart.map(item => {
                    const unitG = getProductEffectiveWeightGrams(item.product, shippingConfig.defaultProductWeightGrams);
                    const lineG = unitG * item.quantity;
                    const varLabel = formatVariantInlineLabel(item.product, item.selectedVariant);
                    return (
                      <div key={getCartLineKey(item.product.id, item.selectedVariant?.id)} className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span className="truncate">
                          {item.product.name}
                          {varLabel ? ` (${varLabel})` : ''}
                          {' '}
                          <span className="text-slate-400">({item.quantity} × {formatWeight(unitG)})</span>
                        </span>
                        <span className="font-mono font-semibold text-slate-800 shrink-0">
                          {formatWeight(lineG)}
                        </span>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-200/70">
                    <span>Carton &amp; emballage de protection</span>
                    <span className="font-mono font-semibold text-slate-700">
                      + {formatWeight(weightInfo.packagingWeightGrams)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 tabular-nums">
                  <span className="font-bold text-slate-900">Poids total calculé du colis</span>
                  <div className="text-right">
                    <span className="font-mono font-black text-sm text-blue-900">
                      {formatWeight(weightInfo.totalWeightGrams)}
                    </span>
                    {activeQuote?.tierLabel && (
                      <span className="ml-2 text-[11px] font-semibold text-blue-700">
                        ({activeQuote.tierLabel})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {weightBlockingReason && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{weightBlockingReason}</span>
                </div>
              )}

              {/* Carrier Choice */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-blue-600" />
                    <span>Mode de retrait / livraison (tarif calculé sur {formatWeight(weightInfo.totalWeightGrams)})</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {effectiveQuotes.map(q => (
                    <div
                      key={q.carrier}
                      onClick={() => setCarrier(q.carrier)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                        carrier === q.carrier
                          ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs text-gray-900 leading-tight">{q.name}</div>
                        <div className="text-[10px] text-gray-500 mt-0.5">{q.delayLabel}</div>
                        {q.tierLabel && (
                          <div className="text-[10px] text-slate-500 mt-1">{q.tierLabel}</div>
                        )}
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-slate-200/70 flex items-baseline justify-between gap-1 tabular-nums">
                        <span className={`text-xs font-black ${q.price === 0 ? 'text-emerald-700' : 'text-blue-700'}`}>
                          {q.price === 0 ? 'Gratuit' : `${q.price.toFixed(2)} €`}
                        </span>
                        {q.isFree && q.basePrice > 0 && (
                          <span className="text-[10px] text-slate-400 line-through">{q.basePrice.toFixed(2)} €</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {loadingQuotes && (
                  <p className="text-[10px] text-slate-400">Calcul des tarifs selon le poids du colis…</p>
                )}
              </div>

              {/* Click & Collect Local Zone Verification & Pickup Schedule Picker */}
              {isClickCollect && (
                <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-blue-200/70 pb-3">
                    <div className="space-y-0.5">
                      <div className="font-bold text-sm text-blue-950 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-blue-700 shrink-0" />
                        <span>Click &amp; Collect — Draguignan &amp; alentours uniquement</span>
                      </div>
                      <div className="text-[11px] text-blue-900/80 flex items-center gap-1.5 flex-wrap">
                        <Store className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                        <span>{pickupStoreAddress}</span>
                        {pickupPrepMinutes > 0 && (
                          <span className="text-blue-700 font-semibold">
                            • Préparation {pickupPrepMinutes >= 60 ? `${Math.round((pickupPrepMinutes / 60) * 10) / 10}h` : `${pickupPrepMinutes} min`}
                          </span>
                        )}
                      </div>
                    </div>
                    {isClientInDraguignanZone && (!requirePresenceConfirmation || clickCollectPresenceConfirmed) && selectedPickupSlot ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{formatPickupSlotSummary(selectedPickupSlot)}</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold">
                        Zone Draguignan requise
                      </span>
                    )}
                  </div>

                  {/* Step A: Local Zone Postal Code Check & Mandatory Presence Confirmation */}
                  <div className="bg-white rounded-xl border border-blue-200/80 p-3.5 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                          <span>1. Vérification de votre code postal (Draguignan &amp; alentours)</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Réservé exclusivement aux clients présents à Draguignan et communes voisines (83300, Trans, Flayosc, Lorgues, Les Arcs, Le Muy, Vidauban, Figanières…).
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={5}
                          value={address.postalCode}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 5);
                            setAddress(prev => ({ ...prev, postalCode: val, country: 'France' }));
                          }}
                          placeholder="ex: 83300"
                          className={`w-28 px-3 py-1.5 border rounded-lg font-mono font-bold text-xs focus:outline-none focus:ring-2 ${
                            isClientInDraguignanZone
                              ? 'border-emerald-400 bg-emerald-50/50 text-emerald-900 focus:ring-emerald-500/30'
                              : isExplicitlyOutOfZone
                                ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:ring-rose-500/30'
                                : 'border-slate-300 bg-white text-slate-900 focus:ring-blue-500/30'
                          }`}
                        />
                        {isClientInDraguignanZone ? (
                          <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold inline-flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" /> Éligible
                          </span>
                        ) : isExplicitlyOutOfZone ? (
                          <span className="px-2 py-1 rounded-lg bg-rose-100 text-rose-800 text-[10px] font-bold">
                            Hors zone
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {isExplicitlyOutOfZone ? (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2">
                        <div className="flex items-start gap-2 font-semibold text-xs">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <span>
                            {!isCountryFrance
                              ? 'Le Click & Collect est disponible uniquement en France pour Draguignan et ses alentours.'
                              : `Le code postal ${normalizedClientPostal} n’appartient pas à Draguignan et ses alentours. Vous ne pouvez pas commander en Click & Collect avec cette adresse.`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCarrier(fallbackDeliveryCarrier)}
                          className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-lg text-[11px] inline-flex items-center gap-1.5"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Choisir une livraison à domicile ou en point relais</span>
                        </button>
                      </div>
                    ) : (
                      requirePresenceConfirmation && (
                        <label
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                            clickCollectPresenceConfirmed
                              ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                              : 'bg-amber-50/70 border-amber-300 text-amber-950'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={clickCollectPresenceConfirmed}
                            onChange={(e) => setClickCollectPresenceConfirmed(e.target.checked)}
                            className="w-4 h-4 mt-0.5 text-blue-600 rounded focus:ring-blue-500 shrink-0"
                          />
                          <span className="text-[11px] font-bold leading-snug">
                            Je confirme être présent(e) à Draguignan ou dans ses alentours et venir retirer personnellement ma commande en boutique au 6 boulevard Général Leclerc, 83300 Draguignan.
                          </span>
                        </label>
                      )
                    )}
                  </div>

                  {/* Step B: Time-Slot Schedule (unlocked once Draguignan zone + presence confirmed) */}
                  {!isClientInDraguignanZone || (requirePresenceConfirmation && !clickCollectPresenceConfirmed) ? (
                    <div className="p-3.5 rounded-xl bg-white/80 border border-dashed border-blue-300 text-center text-xs text-blue-900">
                      {!hasEnteredPostalCode
                        ? 'Indiquez votre code postal (Draguignan et alentours) et confirmez votre présence ci-dessus pour accéder au planning des créneaux.'
                        : !isClientInDraguignanZone
                          ? 'Planning Click & Collect bloqué : réservé aux clients de Draguignan et ses alentours.'
                          : 'Cochez la confirmation de présence à Draguignan et ses alentours ci-dessus pour débloquer le planning de retrait.'}
                    </div>
                  ) : loadingPickupSlots ? (
                    <div className="py-6 text-center text-xs text-blue-800">
                      Chargement du planning selon les horaires d’ouverture de la boutique…
                    </div>
                  ) : pickupDays.length === 0 ? (
                    <div className="py-4 text-center text-xs text-rose-700 font-semibold">
                      Aucun créneau Click &amp; Collect n’est actuellement disponible.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Day strip */}
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {pickupDays.map(day => {
                          const availableCount = day.slots.filter(s => s.available).length;
                          const isSelectedDay = activePickupDay?.date === day.date;
                          const hasBookedSlotOnDay = selectedPickupSlot?.date === day.date;
                          return (
                            <button
                              key={day.date}
                              type="button"
                              onClick={() => setSelectedPickupDate(day.date)}
                              className={`shrink-0 px-3 py-2 rounded-xl border text-left transition-all min-w-[106px] ${
                                isSelectedDay
                                  ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                                  : hasBookedSlotOnDay
                                    ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                                    : day.isOpen && availableCount > 0
                                      ? 'bg-white text-slate-800 border-slate-200 hover:border-blue-400'
                                      : 'bg-slate-100 text-slate-400 border-slate-200'
                              }`}
                            >
                              <div className="text-[11px] font-bold truncate">{day.shortLabel}</div>
                              <div
                                className={`text-[10px] mt-0.5 tabular-nums ${
                                  isSelectedDay
                                    ? 'text-blue-100'
                                    : day.isOpen && availableCount > 0
                                      ? 'text-emerald-700 font-semibold'
                                      : 'text-slate-400'
                                }`}
                              >
                                {!day.isOpen
                                  ? day.isClosedDate
                                    ? 'Fermé (exc.)'
                                    : 'Fermé'
                                  : availableCount > 0
                                    ? `${availableCount} créneau${availableCount > 1 ? 'x' : ''}`
                                    : 'Complet'}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Slots for selected day */}
                      {activePickupDay && (
                        <div className="bg-white rounded-xl border border-blue-100 p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-slate-900">{activePickupDay.dayLabel}</span>
                            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-blue-600" />
                              Horaires d’ouverture : <strong className="text-slate-700">{activePickupDay.hoursSummary}</strong>
                            </span>
                          </div>

                          {!activePickupDay.isOpen ? (
                            <div className="py-4 text-center text-xs text-slate-500">
                              {activePickupDay.isClosedDate
                                ? 'La boutique est exceptionnellement fermée à cette date. Sélectionnez un autre jour.'
                                : 'La boutique est fermée ce jour-là. Sélectionnez un jour ouvré ci-dessus.'}
                            </div>
                          ) : activePickupDay.slots.length === 0 ? (
                            <div className="py-4 text-center text-xs text-slate-500">
                              Aucun créneau défini pour ce jour.
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {morningPickupSlots.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    {afternoonPickupSlots.length > 0 ? 'Matin' : 'Créneaux de la journée'}
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 tabular-nums">
                                    {morningPickupSlots.map(slot => {
                                      const isChosen =
                                        selectedPickupSlot?.date === activePickupDay.date &&
                                        selectedPickupSlot?.timeSlot === slot.timeSlot;
                                      return (
                                        <button
                                          key={slot.timeSlot}
                                          type="button"
                                          disabled={!slot.available}
                                          onClick={() =>
                                            setSelectedPickupSlot({
                                              date: activePickupDay.date,
                                              timeSlot: slot.timeSlot,
                                              label: `${activePickupDay.shortLabel} • ${slot.timeSlot}`
                                            })
                                          }
                                          className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all text-center ${
                                            isChosen
                                              ? 'bg-blue-700 text-white border-blue-700 ring-2 ring-blue-500/30'
                                              : slot.available
                                                ? 'bg-white text-slate-800 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50'
                                                : 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed line-through'
                                          }`}
                                          title={
                                            slot.reason === 'full'
                                              ? 'Créneau complet'
                                              : slot.reason === 'past'
                                                ? 'Délai de préparation dépassé'
                                                : `Réserver ${slot.timeSlot}`
                                          }
                                        >
                                          <div>{slot.timeSlot}</div>
                                          {!slot.available && (
                                            <div className="text-[9px] font-semibold no-underline">
                                              {slot.reason === 'full' ? 'Complet' : 'Indispo'}
                                            </div>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {afternoonPickupSlots.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    Après-midi
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 tabular-nums">
                                    {afternoonPickupSlots.map(slot => {
                                      const isChosen =
                                        selectedPickupSlot?.date === activePickupDay.date &&
                                        selectedPickupSlot?.timeSlot === slot.timeSlot;
                                      return (
                                        <button
                                          key={slot.timeSlot}
                                          type="button"
                                          disabled={!slot.available}
                                          onClick={() =>
                                            setSelectedPickupSlot({
                                              date: activePickupDay.date,
                                              timeSlot: slot.timeSlot,
                                              label: `${activePickupDay.shortLabel} • ${slot.timeSlot}`
                                            })
                                          }
                                          className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all text-center ${
                                            isChosen
                                              ? 'bg-blue-700 text-white border-blue-700 ring-2 ring-blue-500/30'
                                              : slot.available
                                                ? 'bg-white text-slate-800 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50'
                                                : 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed line-through'
                                          }`}
                                          title={
                                            slot.reason === 'full'
                                              ? 'Créneau complet'
                                              : slot.reason === 'past'
                                                ? 'Délai de préparation dépassé'
                                                : `Réserver ${slot.timeSlot}`
                                          }
                                        >
                                          <div>{slot.timeSlot}</div>
                                          {!slot.available && (
                                            <div className="text-[9px] font-semibold no-underline">
                                              {slot.reason === 'full' ? 'Complet' : 'Indispo'}
                                            </div>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Saved Address Quick Picker */}
              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" /> Utiliser une adresse enregistrée :
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map(sa => (
                      <button
                        key={sa.id}
                        type="button"
                        onClick={() => setAddress(prev => ({
                          ...prev,
                          fullName: sa.fullName,
                          phone: sa.phone,
                          address: sa.address,
                          city: sa.city,
                          postalCode: sa.postalCode,
                          country: sa.country
                        }))}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-xl text-xs font-semibold"
                      >
                        {sa.label} ({sa.city})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <h3 className="font-bold text-gray-900 text-base pt-2 border-t border-gray-100">
                {isClickCollect ? '1. Coordonnées & Adresse de facturation' : '1. Coordonnées & Adresse de Livraison & Facturation'}
              </h3>

              {/* Company Checkbox */}
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={address.isCompany}
                    onChange={(e) => setAddress({ ...address, isCompany: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-blue-600" /> C'est une commande pour une société / entreprise
                  </span>
                </label>

                {address.isCompany && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">Raison sociale</label>
                      <input
                        type="text"
                        required={address.isCompany}
                        value={address.companyName || ''}
                        onChange={(e) => setAddress({ ...address, companyName: e.target.value })}
                        placeholder="ex: Myrlan Parapharmacie SARL"
                        className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">Numéro de TVA</label>
                      <input
                        type="text"
                        value={address.vatNumber || ''}
                        onChange={(e) => setAddress({ ...address, vatNumber: e.target.value })}
                        placeholder="ex: FR32984231092"
                        className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Nom et Prénom</label>
                  <input
                    type="text"
                    required
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    placeholder="Marie Dupont"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Email pour facture</label>
                  <input
                    type="email"
                    required
                    value={address.email}
                    onChange={(e) => setAddress({ ...address, email: e.target.value })}
                    placeholder="votre@email.com"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Téléphone mobile</label>
                  <input
                    type="tel"
                    required
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    placeholder="06 12 34 56 78"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Ville</label>
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="Draguignan"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">Adresse postale</label>
                  <input
                    type="text"
                    required
                    value={address.address}
                    onChange={(e) => setAddress({ ...address, address: e.target.value })}
                    placeholder="6 boulevard Général Leclerc"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Code postal</label>
                  <input
                    type="text"
                    required
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                    placeholder="83300"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Pays</label>
                  <select
                    value={address.country}
                    onChange={(e) => setAddress({ ...address, country: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="France">France</option>
                    <option value="Belgique">Belgique</option>
                    <option value="Suisse">Suisse</option>
                    <option value="Luxembourg">Luxembourg</option>
                    <option value="Canada">Canada</option>
                  </select>
                </div>
              </div>

              {clickCollectBlockingReason && !weightBlockingReason && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                    isExplicitlyOutOfZone
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {isExplicitlyOutOfZone ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <Calendar className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <span>{clickCollectBlockingReason}</span>
                </div>
              )}

              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={!isWeightCalculated || exceedsCarrierMaxWeight || Boolean(clickCollectBlockingReason)}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-sm shadow-md transition-all"
                >
                  {loadingQuotes
                    ? 'Calcul du poids...'
                    : isExplicitlyOutOfZone
                      ? 'Click & Collect indisponible hors Draguignan'
                      : clickCollectBlockingReason
                        ? 'Confirmez votre zone et créneau Click & Collect'
                        : 'Continuer vers le mode de paiement'}
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleCompleteOrder} className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900 text-base">2. Mode de Paiement</h3>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-blue-700 font-bold hover:underline"
                >
                  Modifier l'adresse
                </button>
              </div>

              {/* Payment Methods Grid */}
              {availablePaymentOptions.length === 0 ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  Aucun moyen de paiement n’est actuellement activé pour ce mode de livraison. Veuillez choisir le retrait Click &amp; Collect ou contacter la parapharmacie.
                </div>
              ) : (
                <div className={`grid grid-cols-1 ${availablePaymentOptions.length >= 3 ? 'sm:grid-cols-3' : availablePaymentOptions.length === 2 ? 'sm:grid-cols-2' : ''} gap-3`}>
                  {availablePaymentOptions.map(p => {
                    const Icon = p.icon;
                    const isSelected = paymentMethod === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setPaymentMethod(p.id)}
                        className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/30'
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isSelected ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {p.badge}
                          </span>
                        </div>
                        <div>
                          <div className="font-bold text-xs text-gray-900">{p.name}</div>
                          <div className="text-[11px] text-gray-500 mt-0.5 leading-snug">{p.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {isClickCollect && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>Facturation Click &amp; Collect :</strong> la facture comptable définitive est générée uniquement après le retrait de vos produits en boutique et la validation de la vente par l’équipe Myrlan.
                  </div>
                </div>
              )}

              {paymentMethod === 'card' && availablePaymentOptions.some(o => o.id === 'card') && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  {!stripeConfig.loaded ? (
                    <div className="py-4 text-center text-xs font-semibold text-slate-500">
                      Initialisation du formulaire sécurisé Stripe...
                    </div>
                  ) : stripeConfig.stripeEnabled && stripeConfig.publishableKey ? (
                    <StripeCardBox
                      ref={stripeCardRef}
                      publishableKey={stripeConfig.publishableKey}
                      disabled={isProcessing}
                      onCardCompleteChange={setStripeCardComplete}
                    />
                  ) : (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <strong>Paiement en ligne momentanément indisponible :</strong>{' '}
                        la passerelle de paiement par carte bancaire est en cours d’activation. Veuillez réessayer ultérieurement ou sélectionner le retrait Click &amp; Collect si vous êtes à Draguignan.
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Anti-bot invisible honeypot field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="checkout-website">Site web (ne pas remplir)</label>
                <input
                  id="checkout-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypotWebsite}
                  onChange={(e) => setHoneypotWebsite(e.target.value)}
                />
              </div>

              {checkoutError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{checkoutError}</span>
                </div>
              )}

              {/* Anti-phishing reassurance */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">Vigilance anti-hameçonnage :</strong> Myrlan ne vous demandera jamais votre code PIN bancaire, votre mot de passe ou un paiement par lien SMS/WhatsApp en dehors de cette page sécurisée.
                </div>
              </div>

              {/* Order Summary box */}
              <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span>Sous-total articles</span>
                  <span className="font-semibold text-slate-900">{subtotal.toFixed(2)} €</span>
                </div>
                {appliedPromo && discount > 0 && (
                  <div className="flex justify-between text-blue-700 font-semibold">
                    <span>Remise appliquée ({appliedPromo.code} -{appliedPromo.discountPercent}%)</span>
                    <span>-{discount.toFixed(2)} €</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>
                    Livraison ({activeQuote?.name || carrier} • {formatWeight(weightInfo.totalWeightGrams)})
                  </span>
                  <span className="font-semibold text-slate-900">
                    {shippingFee === 0 ? 'Gratuit' : `${shippingFee.toFixed(2)} €`}
                  </span>
                </div>
                {isClickCollect && selectedPickupSlot && (
                  <div className="flex justify-between text-emerald-800 font-semibold">
                    <span>Créneau Click &amp; Collect</span>
                    <span>{formatPickupSlotSummary(selectedPickupSlot)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm pt-2 border-t border-blue-200/70">
                  <div>
                    <div className="font-bold text-blue-900">Total à régler</div>
                    <div className="text-xs text-blue-700">
                      TVA incluse • {activeQuote?.tierLabel || (isClickCollect ? 'Click & Collect' : carrier)}
                    </div>
                  </div>
                  <div className="text-2xl font-black text-blue-800">{total.toFixed(2)} €</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-gray-600 text-xs font-bold hover:bg-gray-100 rounded-xl"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  disabled={
                    isProcessing ||
                    !isWeightCalculated ||
                    exceedsCarrierMaxWeight ||
                    Boolean(clickCollectBlockingReason) ||
                    availablePaymentOptions.length === 0 ||
                    (paymentMethod === 'card' && (!stripeConfig.stripeEnabled || !stripeCardComplete))
                  }
                  className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-sm shadow-lg shadow-blue-600/30 flex items-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {isProcessing
                      ? paymentMethod === 'card'
                        ? 'Paiement sécurisé en cours...'
                        : 'Validation en cours...'
                      : paymentMethod === 'card'
                        ? `Payer par carte • ${total.toFixed(2)} €`
                        : `Valider la commande • ${total.toFixed(2)} €`}
                  </span>
                </button>
              </div>
            </form>
          )}

          {step === 3 && completedOrder && (
            <div className="text-center space-y-6 py-4">
              <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-black text-gray-900">
                  {completedOrder.carrier === 'click_and_collect'
                    ? 'Réservation Click & Collect enregistrée !'
                    : 'Commande validée avec succès !'}
                </h3>
                <p className="text-sm text-gray-600">
                  Récapitulatif envoyé à <strong className="text-blue-700">{completedOrder.shippingAddress.email}</strong>.
                  Numéro de commande : <strong className="font-mono text-blue-700">{completedOrder.id}</strong>.
                </p>
              </div>

              {!isOrderInvoiceReady(completedOrder) && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 max-w-md mx-auto text-left text-xs flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Facture en attente de retrait :</strong> votre facture officielle sera générée automatiquement dès que vous aurez récupéré vos produits et que la boutique aura validé la vente.
                  </span>
                </div>
              )}

              <div className="bg-blue-50 p-4 rounded-2xl border border-blue-200 max-w-md mx-auto text-left space-y-2 text-xs text-blue-900 tabular-nums">
                <div className="flex justify-between font-bold">
                  <span>Mode de retrait / livraison :</span>
                  <span className="uppercase">{completedOrder.carrier}</span>
                </div>
                <div className="flex justify-between">
                  <span>Mode de règlement :</span>
                  <span className="font-semibold text-right">
                    {getPaymentMethodLabel(completedOrder.paymentMethod, completedOrder.paymentStatus)}
                  </span>
                </div>
                {completedOrder.pickupSlot && (
                  <div className="flex justify-between text-emerald-800 font-bold">
                    <span>Créneau Click &amp; Collect :</span>
                    <span>{formatPickupSlotSummary(completedOrder.pickupSlot)}</span>
                  </div>
                )}
                {completedOrder.totalWeightGrams ? (
                  <div className="flex justify-between">
                    <span>Poids total du colis :</span>
                    <span className="font-mono font-bold">{formatWeight(completedOrder.totalWeightGrams)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span>Frais de port :</span>
                  <span className="font-bold">
                    {!completedOrder.shippingFee ? 'Gratuit' : `${completedOrder.shippingFee.toFixed(2)} €`}
                  </span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>
                    {completedOrder.paymentStatus === 'pending_store' ? 'Montant TTC à régler en boutique :' : 'Montant TTC réglé :'}
                  </span>
                  <span>{completedOrder.totalAmount.toFixed(2)} €</span>
                </div>
                <div className="flex justify-between">
                  <span>Points fidélité gagnés :</span>
                  <span className="text-amber-600 font-bold">+{completedOrder.loyaltyPointsEarned} pts</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    const id = completedOrder.id;
                    handleClose();
                    navigate(`/commande-confirmee/${encodeURIComponent(id)}`);
                  }}
                  className="px-6 py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs shadow-md inline-flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  {isOrderInvoiceReady(completedOrder)
                    ? 'Voir ma facture imprimable'
                    : 'Voir mon bon de réservation'}
                </button>
                <button
                  onClick={handleClose}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition-all"
                >
                  Retourner à la boutique
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
