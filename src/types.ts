export interface ProductVariant {
  id: string;
  variety?: string;
  model?: string;
  colorName?: string;
  colorHex?: string;
  price?: number;
  stock: number;
  image?: string;
  ean?: string;
  sku?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory?: string;
  price: number;
  oldPrice?: number;
  image: string;
  galleryImages?: string[];
  rating: number;
  reviewsCount: number;
  stock: number;
  description: string;
  ingredients: string[];
  usage: string;
  tags: ('Bio' | 'Vegan' | 'Sans Paraben' | 'Promo' | 'Best-seller' | 'Hypoallergénique')[];
  volume: string;
  ean: string;
  form: string;
  presentation: string;
  contenance: string;
  weightGrams?: number;
  variety?: string;
  model?: string;
  colorName?: string;
  colorHex?: string;
  variants?: ProductVariant[];
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
  seoKeywords?: string[];
  imageAlt?: string;
  noIndex?: boolean;
  canonicalUrl?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: ProductVariant;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  isCompany?: boolean;
  companyName?: string;
  vatNumber?: string;
  useDifferentBilling?: boolean;
  billingAddress?: {
    fullName: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
  };
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export type PaymentMethod = 'card' | 'store_card' | 'store_cash' | 'cod';
export type PaymentStatus = 'paid' | 'pending_store';
export type ShippingCarrier = 'colissimo' | 'chronopost' | 'mondial_relay' | 'click_and_collect';
export type OrderStatus = 'En préparation' | 'Expédié' | 'En cours de livraison' | 'Livré' | 'Annulée';

export interface ReturnRequest {
  id: string;
  orderId: string;
  reason: string;
  details: string;
  status: 'En cours d\'examen' | 'Approuvé' | 'Remboursé';
  createdAt: string;
}

export type DayOfWeekKey = '1' | '2' | '3' | '4' | '5' | '6' | '0';

export interface DayOpeningHours {
  enabled: boolean;
  morningOpen: string;
  morningClose: string;
  hasAfternoon: boolean;
  afternoonOpen: string;
  afternoonClose: string;
}

export interface ClickAndCollectScheduleConfig {
  slotDurationMinutes: 30 | 60;
  preparationMinutes: number;
  maxAdvanceDays: number;
  maxOrdersPerSlot: number;
  closedDates: string[];
  allowedPostalCodes?: string[];
  requirePresenceConfirmation?: boolean;
  weeklyHours: Record<DayOfWeekKey, DayOpeningHours>;
}

export interface ClickCollectPickupSlot {
  date: string;
  timeSlot: string;
  label?: string;
}

export interface ClickCollectSlotOption {
  timeSlot: string;
  period: 'morning' | 'afternoon';
  available: boolean;
  reason?: 'past' | 'full';
  bookedCount: number;
  maxOrders: number;
}

export interface ClickCollectDaySlots {
  date: string;
  dayOfWeek: DayOfWeekKey;
  dayLabel: string;
  shortLabel: string;
  isOpen: boolean;
  isClosedDate: boolean;
  hoursSummary: string;
  slots: ClickCollectSlotOption[];
}

export interface Order {
  id: string;
  date: string;
  items: CartItem[];
  subtotal?: number;
  discountAmount?: number;
  shippingFee?: number;
  itemsWeightGrams?: number;
  packagingWeightGrams?: number;
  totalWeightGrams?: number;
  promoCode?: string;
  totalAmount: number;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  stripePaymentIntentId?: string;
  carrier: ShippingCarrier;
  pickupSlot?: ClickCollectPickupSlot;
  clickCollectPresenceConfirmed?: boolean;
  invoiceGenerated?: boolean;
  invoiceNumber?: string;
  invoiceGeneratedAt?: string;
  pickupValidatedAt?: string;
  pickupValidatedBy?: string;
  status: OrderStatus;
  trackingNumber: string;
  loyaltyPointsEarned: number;
  userId?: string;
  returnRequest?: ReturnRequest;
}

export interface ShippingWeightTier {
  maxGrams: number;
  price: number;
}

export interface ShippingCarrierConfig {
  id: ShippingCarrier;
  name: string;
  delayLabel: string;
  enabled: boolean;
  freeThreshold: number;
  maxWeightGrams: number;
  tiers: ShippingWeightTier[];
}

export interface ShippingConfig {
  originPostalCode: string;
  packagingWeightGrams: number;
  defaultProductWeightGrams: number;
  carriers: Record<ShippingCarrier, ShippingCarrierConfig>;
  clickAndCollectSchedule?: ClickAndCollectScheduleConfig;
  paymentMethods?: {
    card: boolean;
    store_card: boolean;
    store_cash: boolean;
  };
  updatedAt?: string;
}

export interface ShippingQuoteOption {
  carrier: ShippingCarrier;
  name: string;
  delayLabel: string;
  enabled: boolean;
  price: number;
  basePrice: number;
  isFree: boolean;
  freeThreshold: number;
  totalWeightGrams: number;
  source: 'grid' | 'pickup';
  tierLabel?: string;
  exceedsMaxWeight?: boolean;
}

export interface ShippingQuoteResponse {
  itemsWeightGrams: number;
  packagingWeightGrams: number;
  totalWeightGrams: number;
  subtotal: number;
  weightValid?: boolean;
  missingWeightProducts?: string[];
  quotes: ShippingQuoteOption[];
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
  verifiedPurchase?: boolean;
}

export interface LoyaltyAccount {
  points: number;
  tier: 'Bronze' | 'Silver' | 'Gold';
  history: {
    id: string;
    date: string;
    description: string;
    points: number;
  }[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot' | 'pharmacist';
  senderName?: string;
  text: string;
  timestamp: string;
  createdAt?: string;
}

export interface ChatSession {
  id: string;
  visitorName: string;
  visitorEmail?: string;
  userId?: string;
  status: 'Ouvert' | 'Résolu';
  unreadByAdmin: number;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface UserProfile {
  name: string;
  email: string;
  phone?: string;
  skinType?: string;
  concerns?: string[];
  avatar?: string;
  savedAddresses?: SavedAddress[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'customer';
  skinType?: string;
  concerns?: string[];
  savedAddresses?: SavedAddress[];
  referralCode?: string;
  loyaltyPoints?: number;
  referralsCount?: number;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'customer';
  createdAt?: string;
  ordersCount: number;
  totalSpent: number;
}

export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  minOrder: number;
  description: string;
  active: boolean;
  expiresAt?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'Nouveau' | 'Traité';
  createdAt: string;
}

export interface WebmasterRedirect {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
  active: boolean;
  hits: number;
  createdAt: string;
}

export interface WebmasterConfig {
  siteTitle: string;
  siteDescription: string;
  canonicalBaseUrl: string;
  ogImageUrl: string;
  googleSiteVerification: string;
  bingSiteVerification: string;
  gaMeasurementId: string;
  robotsTxt: string;
  sitemapIncludeProducts: boolean;
  sitemapChangeFreq: 'daily' | 'weekly' | 'monthly';
  enablePharmacyJsonLd: boolean;
  enableProductJsonLd: boolean;
  redirects: WebmasterRedirect[];
  updatedAt: string;
}

export interface WebmasterUrlCheck {
  url: string;
  label: string;
  category: 'Fichier SEO' | 'Page' | 'Produit' | 'Média';
  status: number | 'OK' | 'Erreur';
  ok: boolean;
  note: string;
}

export type AppointmentServiceType =
  | 'conseil_dermo'
  | 'bilan_micronutrition'
  | 'conseil_solaire'
  | 'suivi_maternite'
  | 'routine_capillaire';

export type AppointmentFormat = 'boutique' | 'officine' | 'visio';
export type AppointmentStatus = 'Confirmé' | 'Terminé' | 'Annulé';

export interface PharmacyAppointment {
  id: string;
  serviceType: AppointmentServiceType;
  serviceLabel: string;
  durationMinutes: number;
  format: AppointmentFormat;
  date: string;
  timeSlot: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  notes?: string;
  pharmacistNote?: string;
  status: AppointmentStatus;
  createdAt: string;
  userId?: string;
}

export type SafetySensitivityProfile = 'standard' | 'pregnancy' | 'sensitive' | 'child';

export interface SafetyFinding {
  id: string;
  severity: 'info' | 'warning';
  title: string;
  detail: string;
  productIds: string[];
}

export interface ProductSafetySummary {
  pregnancyStatus: 'compatible' | 'caution';
  pregnancyNote: string;
  minimumAgeLabel: string;
  sensitiveSkinNote: string;
  keyActives: string[];
  findings: SafetyFinding[];
}

export interface CartSafetyReport {
  profile: SafetySensitivityProfile;
  findings: SafetyFinding[];
  timingTips: string[];
  checkedCount: number;
}

export type SecurityEventSeverity = 'info' | 'warning' | 'critical';

export interface SecurityLogEntry {
  id: string;
  timestamp: string;
  category: 'auth' | 'anti_sabotage' | 'medical_privacy' | 'admin' | 'phishing_guard';
  severity: SecurityEventSeverity;
  event: string;
  detail: string;
  actor: string;
  ip: string;
}

export interface ActiveRateBlock {
  key: string;
  scope: string;
  ip: string;
  attempts: number;
  blockedUntil: string;
  remainingMinutes: number;
}

export interface SecurityConfig {
  tokenEpoch: number;
  maxCodGuestAmount: number;
  maxOrderQtyPerItem: number;
  maxOrderTotalItems: number;
  officialDomain: string;
}

export interface AdminSecurityOverview {
  config: SecurityConfig;
  stats: {
    activeBlocksCount: number;
    failedLogins24h: number;
    blockedBotsOrFlood24h: number;
    weakAdminAccountsCount: number;
  };
  weakAdminEmails: string[];
  activeBlocks: ActiveRateBlock[];
  logs: SecurityLogEntry[];
  securityTxtPreview: string;
  headersEnabled: { name: string; value: string }[];
}

export type HeroPresetId =
  | 'officine_navy'
  | 'botanique_sauge'
  | 'clinique_ivoire'
  | 'solaire_dore';

export interface DesignConfig {
  activeHeroId: HeroPresetId;
  customBadge?: string;
  customTitle?: string;
  customSubtitle?: string;
  customPrimaryCtaLabel?: string;
  showTrustBar: boolean;
  updatedAt?: string;
}

export interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  updatedAt?: string;
}

export type EmailTemplateId =
  | 'order_confirmed'
  | 'order_shipped'
  | 'order_delivered'
  | 'appointment_confirmed'
  | 'appointment_completed'
  | 'appointment_cancelled'
  | 'back_in_stock'
  | 'admin_new_customer';

export type EmailTemplateCategory =
  | 'Commandes'
  | 'Rendez-vous'
  | 'Catalogue & CRM'
  | 'Alertes Admin';

export interface EmailTemplate {
  id: EmailTemplateId;
  name: string;
  category: EmailTemplateCategory;
  statusLabel: string;
  triggerEvent: string;
  enabled: boolean;
  recipientEmail?: string;
  subject: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaPath: string;
  accentColor: string;
  footerNote: string;
  availableVariables: string[];
  updatedAt: string;
}

export interface EmailLogEntry {
  id: string;
  templateId: string;
  templateName: string;
  to: string;
  subject: string;
  status: 'Envoyé (SMTP)' | 'Mode Aperçu' | 'Désactivé' | 'Erreur';
  sentAt: string;
}

export interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  email: string;
  status: 'En attente' | 'Notifié';
  createdAt: string;
  notifiedAt?: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  status: 'Actif' | 'Désabonné' | 'Désinscrit';
  source: string;
  subscribedAt: string;
}

export interface EmailCampaign {
  id: string;
  subject: string;
  heading: string;
  recipientCount: number;
  sentAt: string;
  status: 'Envoyée (SMTP)' | 'Mode Aperçu';
}

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  referrerCode: string;
  referredEmail: string;
  orderId: string;
  rewardPoints: number;
  discountGranted: number;
  createdAt: string;
}

export interface ReferralSummary {
  referralCode: string;
  loyaltyPoints: number;
  referralsCount: number;
  rewardPerReferral: number;
  friendDiscountPercent: number;
  referrals: ReferralRecord[];
}

export interface RestockConfig {
  criticalThreshold: number;
  targetStock: number;
  supplierEmail: string;
  supplierName: string;
  autoNotifyOnOrder: boolean;
  updatedAt?: string;
}

export interface RestockNotification {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  ean: string;
  currentStock: number;
  threshold: number;
  severity: 'out' | 'critical';
  acknowledged: boolean;
  triggeredAt: string;
}

export interface RestockOrderLine {
  productId: string;
  name: string;
  brand: string;
  ean: string;
  currentStock: number;
  orderQty: number;
  unitPrice: number;
}

export interface RestockEmailRecord {
  id: string;
  to: string;
  supplierName: string;
  subject: string;
  itemsCount: number;
  totalUnits: number;
  items: RestockOrderLine[];
  status: 'Envoyé (SMTP)' | 'Mode Aperçu' | 'Erreur';
  sentAt: string;
  actor: string;
}

export type ClickCollectExpressStatus = 'Reçue' | 'En préparation' | 'Prête en boutique' | 'Récupérée' | 'Annulée';

export interface ClickCollectExpressRequest {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  productListText: string;
  notes?: string;
  pickupPreference: string;
  hasPhoto?: boolean;
  pickupCode: string;
  status: ClickCollectExpressStatus;
  adminNote?: string;
  estimatedTotal?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface GoogleMapsReviewsConfig {
  enabled: boolean;
  placeId: string;
  sectionTitle: string;
  sectionSubtitle: string;
  minRating: number;
  maxReviews: number;
  showWriteReviewButton: boolean;
  showAllReviewsLink: boolean;
  hiddenReviewNames: string[];
  updatedAt?: string;
}

export interface GoogleMapsPlaceReview {
  name: string;
  rating: number;
  relativePublishTimeDescription: string;
  publishTime?: string;
  text: string;
  authorName: string;
  authorUri?: string;
  authorPhotoUri?: string;
  googleMapsUri?: string;
  flagContentUri?: string;
  hidden?: boolean;
}

export interface GoogleMapsPlaceSummary {
  placeId: string;
  displayName: string;
  formattedAddress?: string;
  rating: number;
  userRatingCount: number;
  googleMapsUri?: string;
  reviewsUri?: string;
  writeAReviewUri?: string;
  fetchedAt: string;
}

export interface GooglePlaceSearchCandidate {
  id: string;
  displayName: string;
  formattedAddress: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
}

export interface GoogleMapsReviewsResponse {
  config: GoogleMapsReviewsConfig;
  hasApiKey: boolean;
  hasPlaceId: boolean;
  place: GoogleMapsPlaceSummary | null;
  reviews: GoogleMapsPlaceReview[];
  error?: string;
  quotaExceeded?: boolean;
}

export interface MenuSubItemConfig {
  id: string;
  label: string;
  path: string;
  active: boolean;
  categoryFilter?: string;
  subcategoryFilter?: string;
}

export interface MenuItemConfig {
  id: string;
  label: string;
  path: string;
  active: boolean;
  isCustom?: boolean;
  categoryFilter?: string;
  subcategoryFilter?: string;
  children?: MenuSubItemConfig[];
}

export interface CatalogSubcategoryConfig {
  id: string;
  name: string;
  active: boolean;
}

export interface CatalogCategoryConfig {
  id: string;
  name: string;
  active: boolean;
  subcategories: CatalogSubcategoryConfig[];
}

