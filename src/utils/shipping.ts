import {
  ClickAndCollectScheduleConfig,
  ClickCollectPickupSlot,
  DayOfWeekKey,
  DayOpeningHours,
  Order,
  PaymentMethod,
  Product,
  ShippingCarrier,
  ShippingCarrierConfig,
  ShippingConfig,
  ShippingQuoteOption
} from '../types';

export const WEEKDAY_ORDER: { key: DayOfWeekKey; label: string; short: string }[] = [
  { key: '1', label: 'Lundi', short: 'Lun.' },
  { key: '2', label: 'Mardi', short: 'Mar.' },
  { key: '3', label: 'Mercredi', short: 'Mer.' },
  { key: '4', label: 'Jeudi', short: 'Jeu.' },
  { key: '5', label: 'Vendredi', short: 'Ven.' },
  { key: '6', label: 'Samedi', short: 'Sam.' },
  { key: '0', label: 'Dimanche', short: 'Dim.' }
];

export const DEFAULT_DRAGUIGNAN_POSTAL_CODES: string[] = [
  '83300', // Draguignan, Châteaudouble
  '83720', // Trans-en-Provence
  '83780', // Flayosc
  '83510', // Lorgues, Saint-Antonin-du-Var
  '83460', // Les Arcs, Taradeau
  '83490', // Le Muy
  '83550', // Vidauban
  '83920', // La Motte
  '83830', // Figanières, Callas, Claviers, Bargemon, Montferrat
  '83111', // Ampus
  '83690', // Salernes, Villecroze, Sillans-la-Cascade
  '83630', // Aups, Bauduen, Vérignon
  '83340', // Le Luc, Le Cannet-des-Maures, Flassans
  '83570', // Carcès, Cotignac, Entrecasteaux
  '83440', // Fayence, Seillans, Callian, Montauroux, Tourrettes
  '83520', // Roquebrune-sur-Argens
  '83480', // Puget-sur-Argens
  '83600', // Fréjus
  '83700', // Saint-Raphaël
  '83120', // Sainte-Maxime
  '83840'  // Comps-sur-Artuby, Bargème
];

export const DEFAULT_CLICK_AND_COLLECT_SCHEDULE: ClickAndCollectScheduleConfig = {
  slotDurationMinutes: 30,
  preparationMinutes: 120,
  maxAdvanceDays: 14,
  maxOrdersPerSlot: 6,
  closedDates: [],
  allowedPostalCodes: [...DEFAULT_DRAGUIGNAN_POSTAL_CODES],
  requirePresenceConfirmation: true,
  weeklyHours: {
    '1': { enabled: true, morningOpen: '09:00', morningClose: '12:30', hasAfternoon: true, afternoonOpen: '14:00', afternoonClose: '19:00' },
    '2': { enabled: true, morningOpen: '09:00', morningClose: '12:30', hasAfternoon: true, afternoonOpen: '14:00', afternoonClose: '19:00' },
    '3': { enabled: true, morningOpen: '09:00', morningClose: '12:30', hasAfternoon: true, afternoonOpen: '14:00', afternoonClose: '19:00' },
    '4': { enabled: true, morningOpen: '09:00', morningClose: '12:30', hasAfternoon: true, afternoonOpen: '14:00', afternoonClose: '19:00' },
    '5': { enabled: true, morningOpen: '09:00', morningClose: '12:30', hasAfternoon: true, afternoonOpen: '14:00', afternoonClose: '19:00' },
    '6': { enabled: true, morningOpen: '09:00', morningClose: '12:30', hasAfternoon: true, afternoonOpen: '14:00', afternoonClose: '18:30' },
    '0': { enabled: false, morningOpen: '09:30', morningClose: '12:30', hasAfternoon: false, afternoonOpen: '14:00', afternoonClose: '18:00' }
  }
};

export function normalizePostalCode5(raw?: string): string {
  return String(raw || '').replace(/\s+/g, '').replace(/[^0-9]/g, '').slice(0, 5);
}

export function isPostalCodeInDraguignanZone(
  postalCode?: string,
  allowedPostalCodes?: string[],
  country?: string
): boolean {
  const cleanCountry = String(country || 'France').trim().toLowerCase();
  if (cleanCountry && cleanCountry !== 'france' && cleanCountry !== 'fr') {
    return false;
  }
  const cp = normalizePostalCode5(postalCode);
  if (cp.length !== 5) return false;
  const list =
    Array.isArray(allowedPostalCodes) && allowedPostalCodes.length > 0
      ? allowedPostalCodes
      : DEFAULT_DRAGUIGNAN_POSTAL_CODES;
  return list.includes(cp);
}

export function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || '').trim());
  if (!match) return null;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function generateTimeSlotsForDay(
  dayHours: DayOpeningHours | undefined,
  slotDurationMinutes: number
): { timeSlot: string; period: 'morning' | 'afternoon'; startMinutes: number }[] {
  if (!dayHours || !dayHours.enabled) return [];
  const step = slotDurationMinutes === 60 ? 60 : 30;
  const slots: { timeSlot: string; period: 'morning' | 'afternoon'; startMinutes: number }[] = [];

  const addWindow = (openStr: string, closeStr: string, period: 'morning' | 'afternoon') => {
    const start = parseTimeToMinutes(openStr);
    const end = parseTimeToMinutes(closeStr);
    if (start === null || end === null || end - start < step) return;
    for (let t = start; t + step <= end; t += step) {
      slots.push({
        timeSlot: `${formatMinutesToHHMM(t)} - ${formatMinutesToHHMM(t + step)}`,
        period,
        startMinutes: t
      });
    }
  };

  addWindow(dayHours.morningOpen, dayHours.morningClose, 'morning');
  if (dayHours.hasAfternoon) {
    addWindow(dayHours.afternoonOpen, dayHours.afternoonClose, 'afternoon');
  }
  return slots;
}

export function formatDayHoursSummary(dayHours?: DayOpeningHours): string {
  if (!dayHours || !dayHours.enabled) return 'Fermé';
  if (dayHours.hasAfternoon) {
    return `${dayHours.morningOpen}–${dayHours.morningClose} / ${dayHours.afternoonOpen}–${dayHours.afternoonClose}`;
  }
  return `${dayHours.morningOpen}–${dayHours.morningClose}`;
}

export function formatPickupSlotSummary(slot?: ClickCollectPickupSlot): string {
  if (!slot) return '';
  if (slot.label) return slot.label;
  try {
    const [y, m, d] = slot.date.split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
    const dateLabel = new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC'
    }).format(dt);
    const cap = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);
    return `${cap} • ${slot.timeSlot}`;
  } catch {
    return `${slot.date} • ${slot.timeSlot}`;
  }
}

export function isOrderInvoiceReady(
  order?: Pick<Order, 'carrier' | 'invoiceGenerated'> | null
): boolean {
  if (!order) return false;
  if (order.carrier !== 'click_and_collect') return true;
  return order.invoiceGenerated === true;
}

export function getPaymentMethodLabel(
  method?: PaymentMethod,
  paymentStatus?: Order['paymentStatus']
): string {
  switch (method) {
    case 'card':
      return 'Carte bancaire en ligne (Réglé)';
    case 'store_card':
      return paymentStatus === 'paid'
        ? 'Carte bancaire au magasin (Réglé)'
        : 'Carte bancaire au magasin (À régler au retrait)';
    case 'store_cash':
      return paymentStatus === 'paid'
        ? 'Espèces au magasin (Réglé)'
        : 'Espèces au magasin (À régler au retrait)';
    case 'cod':
      return paymentStatus === 'paid'
        ? 'Paiement au magasin (Réglé)'
        : 'Paiement au magasin (À régler au retrait)';
    default:
      return 'Carte bancaire en ligne';
  }
}

export function getPaymentMethodShortLabel(method?: PaymentMethod): string {
  switch (method) {
    case 'card':
      return 'CB en ligne';
    case 'store_card':
      return 'CB au magasin';
    case 'store_cash':
      return 'Espèces magasin';
    case 'cod':
      return 'Au magasin';
    default:
      return 'CB en ligne';
  }
}

export function getPaymentMethodPdfLabel(
  method?: PaymentMethod,
  paymentStatus?: Order['paymentStatus']
): string {
  switch (method) {
    case 'card':
      return 'Carte bancaire en ligne (Regle)';
    case 'store_card':
      return paymentStatus === 'paid'
        ? 'Carte bancaire au magasin - TPE (Regle)'
        : 'Carte bancaire au magasin - TPE';
    case 'store_cash':
      return paymentStatus === 'paid'
        ? 'Especes au magasin (Regle)'
        : 'Especes au magasin';
    case 'cod':
      return 'Paiement au magasin (Regle)';
    default:
      return 'Carte bancaire en ligne (Regle)';
  }
}

export function getPaymentMethodBadgeClass(method?: PaymentMethod): string {
  switch (method) {
    case 'card':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'store_card':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'store_cash':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'cod':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}

export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  originPostalCode: '83300',
  packagingWeightGrams: 120,
  defaultProductWeightGrams: 200,
  clickAndCollectSchedule: DEFAULT_CLICK_AND_COLLECT_SCHEDULE,
  paymentMethods: {
    card: true,
    store_card: true,
    store_cash: true
  },
  carriers: {
    colissimo: {
      id: 'colissimo',
      name: 'Colissimo Domicile',
      delayLabel: '48h – 72h',
      enabled: true,
      freeThreshold: 49,
      maxWeightGrams: 30000,
      tiers: [
        { maxGrams: 250, price: 4.95 },
        { maxGrams: 500, price: 6.70 },
        { maxGrams: 750, price: 7.60 },
        { maxGrams: 1000, price: 8.25 },
        { maxGrams: 2000, price: 9.55 },
        { maxGrams: 5000, price: 14.65 },
        { maxGrams: 10000, price: 21.30 },
        { maxGrams: 30000, price: 34.15 }
      ]
    },
    chronopost: {
      id: 'chronopost',
      name: 'Chronopost Express 24h',
      delayLabel: '24h avant 13h',
      enabled: true,
      freeThreshold: 0,
      maxWeightGrams: 30000,
      tiers: [
        { maxGrams: 500, price: 11.90 },
        { maxGrams: 1000, price: 13.90 },
        { maxGrams: 2000, price: 16.90 },
        { maxGrams: 5000, price: 22.90 },
        { maxGrams: 10000, price: 31.90 },
        { maxGrams: 30000, price: 49.90 }
      ]
    },
    mondial_relay: {
      id: 'mondial_relay',
      name: 'Mondial Relay Point Relais',
      delayLabel: '3 – 4 jours ouvrés',
      enabled: true,
      freeThreshold: 49,
      maxWeightGrams: 30000,
      tiers: [
        { maxGrams: 500, price: 4.30 },
        { maxGrams: 1000, price: 5.40 },
        { maxGrams: 2000, price: 6.60 },
        { maxGrams: 5000, price: 11.40 },
        { maxGrams: 10000, price: 14.90 },
        { maxGrams: 30000, price: 28.90 }
      ]
    },
    click_and_collect: {
      id: 'click_and_collect',
      name: 'Click & Collect Draguignan',
      delayLabel: 'Retrait sur créneau en boutique',
      enabled: true,
      freeThreshold: 0,
      maxWeightGrams: 30000,
      tiers: [{ maxGrams: 30000, price: 0 }]
    }
  }
};

export function estimateWeightGramsFromVolume(volume?: string, fallbackGrams = 200): number {
  const raw = String(volume || '').trim().toLowerCase();
  if (!raw) return fallbackGrams;

  const kgMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*kg\b/);
  if (kgMatch) {
    const val = parseFloat(kgMatch[1].replace(',', '.'));
    if (!Number.isNaN(val) && val > 0) return Math.min(30000, Math.round(val * 1000 + 80));
  }

  const lMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*l\b/);
  if (lMatch) {
    const val = parseFloat(lMatch[1].replace(',', '.'));
    if (!Number.isNaN(val) && val > 0) return Math.min(30000, Math.round(val * 1050 + 80));
  }

  const mlMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*ml\b/);
  if (mlMatch) {
    const val = parseFloat(mlMatch[1].replace(',', '.'));
    if (!Number.isNaN(val) && val > 0) {
      const containerTare = val <= 50 ? 45 : val <= 200 ? 55 : 70;
      return Math.min(30000, Math.max(30, Math.round(val * 1.05 + containerTare)));
    }
  }

  const gMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*g(?:r|rammes?)?\b/);
  if (gMatch) {
    const val = parseFloat(gMatch[1].replace(',', '.'));
    if (!Number.isNaN(val) && val > 0) {
      return Math.min(30000, Math.max(25, Math.round(val + 40)));
    }
  }

  const capsMatch = raw.match(/(\d+)\s*(?:gélules?|gelules?|comprimés?|comprimes?|capsules?|sachets?|sticks?|ampoules?)/);
  if (capsMatch) {
    const count = parseInt(capsMatch[1], 10);
    if (!Number.isNaN(count) && count > 0) {
      return Math.min(30000, Math.max(60, Math.round(count * 1.2 + 55)));
    }
  }

  return fallbackGrams;
}

export function formatWeight(grams: number): string {
  const safe = Math.max(0, Math.round(Number(grams) || 0));
  if (safe >= 1000) {
    const kg = (safe / 1000).toFixed(2).replace('.', ',');
    return `${kg} kg`;
  }
  return `${safe} g`;
}

export function getProductEffectiveWeightGrams(
  product: Pick<Product, 'weightGrams' | 'volume'>,
  defaultWeightGrams = 200
): number {
  const explicit = Number(product.weightGrams);
  if (!Number.isNaN(explicit) && explicit > 0) {
    return Math.round(explicit);
  }
  return estimateWeightGramsFromVolume(product.volume, defaultWeightGrams);
}

export function calculateCartWeightGrams(
  items: { product: Pick<Product, 'weightGrams' | 'volume'>; quantity: number }[],
  config: ShippingConfig = DEFAULT_SHIPPING_CONFIG
): { itemsWeightGrams: number; packagingWeightGrams: number; totalWeightGrams: number } {
  if (!items || items.length === 0) {
    return { itemsWeightGrams: 0, packagingWeightGrams: 0, totalWeightGrams: 0 };
  }
  const defaultUnit = Number(config.defaultProductWeightGrams) || 200;
  const itemsWeightGrams = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    if (qty <= 0) return sum;
    return sum + getProductEffectiveWeightGrams(item.product, defaultUnit) * qty;
  }, 0);
  const packagingWeightGrams = itemsWeightGrams > 0 ? Math.max(0, Math.round(Number(config.packagingWeightGrams) || 0)) : 0;
  return {
    itemsWeightGrams,
    packagingWeightGrams,
    totalWeightGrams: itemsWeightGrams + packagingWeightGrams
  };
}

export function calculateCarrierQuote(
  carrierId: ShippingCarrier,
  subtotal: number,
  totalWeightGrams: number,
  config: ShippingConfig = DEFAULT_SHIPPING_CONFIG
): ShippingQuoteOption {
  const carrierCfg: ShippingCarrierConfig =
    config.carriers?.[carrierId] || DEFAULT_SHIPPING_CONFIG.carriers[carrierId];

  if (carrierId === 'click_and_collect') {
    return {
      carrier: 'click_and_collect',
      name: carrierCfg.name,
      delayLabel: carrierCfg.delayLabel,
      enabled: carrierCfg.enabled,
      price: 0,
      basePrice: 0,
      isFree: true,
      freeThreshold: 0,
      totalWeightGrams,
      source: 'pickup',
      tierLabel: 'Retrait gratuit en boutique'
    };
  }

  const sortedTiers = [...(carrierCfg.tiers || [])].sort((a, b) => a.maxGrams - b.maxGrams);
  const effectiveWeight = Math.max(1, totalWeightGrams);
  const matchedTier =
    sortedTiers.find(t => effectiveWeight <= t.maxGrams) ||
    sortedTiers[sortedTiers.length - 1] ||
    { maxGrams: 30000, price: 4.95 };

  const maxLimit = carrierCfg.maxWeightGrams || 30000;
  const exceedsMaxWeight = totalWeightGrams > maxLimit;
  const basePrice = Number(matchedTier.price || 0);
  const freeThreshold = Number(carrierCfg.freeThreshold || 0);
  const isFree = totalWeightGrams === 0 || (freeThreshold > 0 && subtotal >= freeThreshold);
  const finalPrice = isFree ? 0 : Number(basePrice.toFixed(2));

  return {
    carrier: carrierId,
    name: carrierCfg.name,
    delayLabel: carrierCfg.delayLabel,
    enabled: carrierCfg.enabled,
    price: finalPrice,
    basePrice: Number(basePrice.toFixed(2)),
    isFree,
    freeThreshold,
    totalWeightGrams,
    source: 'grid',
    tierLabel: `Tranche ≤ ${formatWeight(matchedTier.maxGrams)}`,
    exceedsMaxWeight
  };
}

export function calculateAllCarrierQuotes(
  subtotal: number,
  totalWeightGrams: number,
  config: ShippingConfig = DEFAULT_SHIPPING_CONFIG
): ShippingQuoteOption[] {
  const order: ShippingCarrier[] = ['click_and_collect', 'colissimo', 'chronopost', 'mondial_relay'];
  return order.map(id => calculateCarrierQuote(id, subtotal, totalWeightGrams, config));
}
