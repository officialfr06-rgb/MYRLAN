import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Package,
  Globe,
  Sparkles,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Upload,
  Search,
  EyeOff,
  Scale,
  Trash2,
  Palette,
  Plus
} from 'lucide-react';
import { Product, ProductVariant } from '../types';
import { CATEGORIES } from '../data/mockProducts';
import { useShop } from '../context/ShopContext';
import {
  slugifyText,
  buildDefaultProductSlug,
  buildDefaultMetaTitle,
  buildDefaultMetaDescription,
  buildDefaultImageAlt
} from '../utils/seo';
import { estimateWeightGramsFromVolume, formatWeight } from '../utils/shipping';
import { MAKEUP_COLOR_PRESETS, sanitizeHexColor } from '../utils/productVariants';

const PRODUCT_TAGS: Product['tags'][number][] = [
  'Bio',
  'Vegan',
  'Sans Paraben',
  'Promo',
  'Best-seller',
  'Hypoallergénique'
];

export type ProductFormPayload = Omit<Product, 'id' | 'rating' | 'reviewsCount'>;

interface AdminProductFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialProduct?: Product | null;
  onClose: () => void;
  onSubmit: (payload: ProductFormPayload) => Promise<boolean>;
  uploadImageToServer: (file: File) => Promise<string | null>;
}

interface VariantDraft {
  id: string;
  variety: string;
  model: string;
  colorName: string;
  colorHex: string;
  price: string;
  stock: string;
  image: string;
  ean: string;
  sku: string;
}

interface FormState {
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: string;
  oldPrice: string;
  image: string;
  galleryImages: string[];
  stock: string;
  description: string;
  ingredients: string;
  usage: string;
  tags: Product['tags'][number][];
  volume: string;
  weightGrams: string;
  ean: string;
  form: string;
  presentation: string;
  variety: string;
  model: string;
  colorName: string;
  colorHex: string;
  variants: VariantDraft[];
  slug: string;
  metaTitle: string;
  metaDescription: string;
  seoKeywords: string;
  imageAlt: string;
  noIndex: boolean;
  canonicalUrl: string;
}

const DEFAULT_FORM_STATE: FormState = {
  name: '',
  brand: '',
  category: 'Soins du visage',
  subcategory: '',
  price: '19.90',
  oldPrice: '',
  image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=800',
  galleryImages: [],
  stock: '30',
  description: '',
  ingredients: '',
  usage: '',
  tags: [],
  volume: '',
  weightGrams: '',
  ean: '',
  form: '',
  presentation: '',
  variety: '',
  model: '',
  colorName: '',
  colorHex: '#EBBFA8',
  variants: [],
  slug: '',
  metaTitle: '',
  metaDescription: '',
  seoKeywords: '',
  imageAlt: '',
  noIndex: false,
  canonicalUrl: ''
};

function productToFormState(p: Product): FormState {
  return {
    name: p.name || '',
    brand: p.brand || '',
    category: p.category || 'Soins du visage',
    subcategory: p.subcategory || '',
    price: String(p.price ?? ''),
    oldPrice: p.oldPrice !== undefined && p.oldPrice !== null ? String(p.oldPrice) : '',
    image: p.image || '',
    galleryImages: Array.isArray(p.galleryImages) ? p.galleryImages : [],
    stock: String(p.stock ?? 0),
    description: p.description || '',
    ingredients: Array.isArray(p.ingredients) ? p.ingredients.join(', ') : '',
    usage: p.usage || '',
    tags: Array.isArray(p.tags) ? p.tags : [],
    volume: p.volume || p.contenance || '',
    weightGrams: String(
      p.weightGrams && p.weightGrams > 0
        ? Math.round(p.weightGrams)
        : estimateWeightGramsFromVolume(p.volume || p.contenance, 200)
    ),
    ean: p.ean || '',
    form: p.form || '',
    presentation: p.presentation || '',
    variety: p.variety || '',
    model: p.model || '',
    colorName: p.colorName || '',
    colorHex: sanitizeHexColor(p.colorHex) || '#EBBFA8',
    variants: Array.isArray(p.variants)
      ? p.variants.map((v, idx) => ({
          id: v.id || `var-${idx}-${Date.now().toString(36)}`,
          variety: v.variety || '',
          model: v.model || '',
          colorName: v.colorName || '',
          colorHex: sanitizeHexColor(v.colorHex) || '#EBBFA8',
          price: v.price !== undefined && v.price !== null ? String(v.price) : '',
          stock: String(v.stock ?? 0),
          image: v.image || '',
          ean: v.ean || '',
          sku: v.sku || ''
        }))
      : [],
    slug: p.slug || buildDefaultProductSlug(p.name, p.brand),
    metaTitle: p.metaTitle || '',
    metaDescription: p.metaDescription || '',
    seoKeywords: Array.isArray(p.seoKeywords) ? p.seoKeywords.join(', ') : '',
    imageAlt: p.imageAlt || '',
    noIndex: Boolean(p.noIndex),
    canonicalUrl: p.canonicalUrl || ''
  };
}

export const AdminProductFormModal: React.FC<AdminProductFormModalProps> = ({
  isOpen,
  mode,
  initialProduct,
  onClose,
  onSubmit,
  uploadImageToServer
}) => {
  const { catalogCategories } = useShop();
  const [activeTab, setActiveTab] = useState<'general' | 'seo'>('general');
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE);
  const [slugTouched, setSlugTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    const dynamicNames = catalogCategories.filter(c => c.active).map(c => c.name);
    const base = dynamicNames.length > 0 ? dynamicNames : CATEGORIES.filter(c => c !== 'Tous');
    if (form.category && !base.includes(form.category)) {
      return [...base, form.category];
    }
    return base;
  }, [catalogCategories, form.category]);

  const availableSubcategories = useMemo(() => {
    const matched = catalogCategories.find(c => c.name === form.category);
    const subs = (matched?.subcategories || []).filter(s => s.active).map(s => s.name);
    if (form.subcategory && !subs.includes(form.subcategory)) {
      return [...subs, form.subcategory];
    }
    return subs;
  }, [catalogCategories, form.category, form.subcategory]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('general');
    setFormError(null);
    if (mode === 'edit' && initialProduct) {
      setForm(productToFormState(initialProduct));
      setSlugTouched(true);
    } else {
      setForm(DEFAULT_FORM_STATE);
      setSlugTouched(false);
    }
  }, [isOpen, mode, initialProduct]);

  const handleNameChange = (value: string) => {
    setForm(prev => ({
      ...prev,
      name: value,
      slug: !slugTouched ? slugifyText(value) : prev.slug
    }));
  };

  const handleAutoFillSeo = () => {
    const generatedSlug = buildDefaultProductSlug(form.name, form.brand);
    const generatedTitle = buildDefaultMetaTitle(form.name, form.brand, form.volume);
    const generatedDesc = buildDefaultMetaDescription(form.name, form.brand, form.description, form.volume);
    const generatedAlt = buildDefaultImageAlt(form.name, form.brand, form.volume);
    const keywordParts = [
      form.name.trim(),
      form.brand.trim(),
      form.category.trim(),
      'parapharmacie',
      ...form.tags
    ].filter(Boolean);
    const uniqueKeywords = Array.from(new Set(keywordParts.map(k => k.toLowerCase()))).slice(0, 8);

    setForm(prev => ({
      ...prev,
      slug: prev.slug.trim() || generatedSlug,
      metaTitle: generatedTitle,
      metaDescription: generatedDesc,
      imageAlt: generatedAlt,
      seoKeywords: prev.seoKeywords.trim() || uniqueKeywords.join(', ')
    }));
  };

  const toggleTag = (tag: Product['tags'][number]) => {
    setForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const mandatoryIssues = useMemo(() => {
    const issues: string[] = [];
    if (!form.name.trim()) issues.push('Nom du produit');
    if (!form.brand.trim()) issues.push('Marque / Laboratoire');
    if (!form.category.trim()) issues.push('Catégorie');
    const parsedPrice = parseFloat(form.price);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) issues.push('Prix TTC (> 0 €)');
    const parsedStock = parseInt(form.stock, 10);
    if (Number.isNaN(parsedStock) || parsedStock < 0) issues.push('Stock initial');
    if (!form.volume.trim()) issues.push('Volume / Contenance');
    const parsedWeight = parseInt(form.weightGrams, 10);
    if (Number.isNaN(parsedWeight) || parsedWeight < 1 || parsedWeight > 30000) {
      issues.push('Poids brut en grammes (1 – 30 000 g)');
    }
    if (!/^\d{8,14}$/.test(form.ean.replace(/\s+/g, ''))) issues.push('Code EAN (8 à 14 chiffres)');
    if (!form.image.trim()) issues.push('Image produit');
    if (form.description.trim().length < 20) issues.push('Description clinique (min. 20 car.)');
    if (!form.usage.trim()) issues.push('Conseils d’utilisation');
    return issues;
  }, [form]);

  const previewSlug = useMemo(
    () => slugifyText(form.slug || form.name) || 'nom-du-produit',
    [form.slug, form.name]
  );

  const effectiveMetaTitle = useMemo(
    () => form.metaTitle.trim() || buildDefaultMetaTitle(form.name || 'Nom du produit', form.brand, form.volume),
    [form.metaTitle, form.name, form.brand, form.volume]
  );

  const effectiveMetaDescription = useMemo(
    () =>
      form.metaDescription.trim() ||
      buildDefaultMetaDescription(form.name || 'Produit', form.brand, form.description, form.volume),
    [form.metaDescription, form.name, form.brand, form.description, form.volume]
  );

  const seoChecks = useMemo(() => {
    const titleLen = effectiveMetaTitle.length;
    const descLen = effectiveMetaDescription.length;
    const slugOk = previewSlug.length >= 3 && previewSlug !== 'nom-du-produit';
    const titleOk = titleLen >= 25 && titleLen <= 60;
    const descOk = descLen >= 100 && descLen <= 160;
    const altOk = (form.imageAlt.trim() || '').length >= 10;
    const eanOk = /^\d{8,14}$/.test(form.ean.replace(/\s+/g, ''));
    const score = [slugOk, titleOk, descOk, altOk, eanOk].filter(Boolean).length;
    return { slugOk, titleOk, descOk, altOk, eanOk, score, total: 5, titleLen, descLen };
  }, [effectiveMetaTitle, effectiveMetaDescription, previewSlug, form.imageAlt, form.ean]);

  const parsedKeywordsList = useMemo(
    () =>
      form.seoKeywords
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 15),
    [form.seoKeywords]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (mandatoryIssues.length > 0) {
      setActiveTab('general');
      setFormError(`Champs obligatoires à compléter : ${mandatoryIssues.join(', ')}.`);
      return;
    }

    const priceNum = parseFloat(form.price);
    const oldPriceNum = form.oldPrice.trim() ? parseFloat(form.oldPrice) : undefined;
    if (oldPriceNum !== undefined && (Number.isNaN(oldPriceNum) || oldPriceNum <= priceNum)) {
      setActiveTab('general');
      setFormError('L’ancien prix barré doit être supérieur au prix TTC actuel (ou laissé vide).');
      return;
    }

    setSubmitting(true);
    try {
      const cleanEan = form.ean.replace(/\s+/g, '').trim();
      const cleanedVariants: ProductVariant[] = form.variants
        .filter(v => v.variety.trim() || v.model.trim() || v.colorName.trim())
        .map((v, idx) => {
          const parsedVarPrice = v.price.trim() ? parseFloat(v.price) : undefined;
          return {
            id: v.id || `var-${Date.now().toString(36)}-${idx}`,
            ...(v.variety.trim() ? { variety: v.variety.trim() } : {}),
            ...(v.model.trim() ? { model: v.model.trim() } : {}),
            ...(v.colorName.trim() ? { colorName: v.colorName.trim() } : {}),
            ...(sanitizeHexColor(v.colorHex) ? { colorHex: sanitizeHexColor(v.colorHex) } : {}),
            ...(parsedVarPrice && !Number.isNaN(parsedVarPrice) && parsedVarPrice > 0
              ? { price: Number(parsedVarPrice.toFixed(2)) }
              : {}),
            stock: Math.max(0, parseInt(v.stock, 10) || 0),
            ...(v.image.trim() ? { image: v.image.trim() } : {}),
            ...(v.ean.replace(/\s+/g, '').trim() ? { ean: v.ean.replace(/\s+/g, '').trim() } : {}),
            ...(v.sku.trim() ? { sku: v.sku.trim() } : {})
          };
        });
      const finalStock = cleanedVariants.length > 0
        ? cleanedVariants.reduce((sum, v) => sum + v.stock, 0)
        : Math.max(0, parseInt(form.stock, 10) || 0);

      const payload: ProductFormPayload = {
        name: form.name.trim(),
        brand: form.brand.trim(),
        category: form.category.trim(),
        ...(form.subcategory.trim() ? { subcategory: form.subcategory.trim() } : { subcategory: '' }),
        price: priceNum,
        ...(oldPriceNum ? { oldPrice: oldPriceNum } : {}),
        image: form.image.trim(),
        galleryImages: form.galleryImages,
        stock: finalStock,
        description: form.description.trim(),
        ingredients: form.ingredients
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
        usage: form.usage.trim(),
        tags: form.tags,
        volume: form.volume.trim(),
        contenance: form.volume.trim(),
        weightGrams: Math.min(30000, Math.max(1, parseInt(form.weightGrams, 10) || 200)),
        ean: cleanEan,
        form: form.form.trim() || 'Soin parapharmaceutique',
        presentation: form.presentation.trim() || form.volume.trim(),
        variety: form.variety.trim() || cleanedVariants[0]?.variety || 'Formule Classique',
        model: form.model.trim() || cleanedVariants[0]?.model || form.presentation.trim() || form.volume.trim(),
        colorName: form.colorName.trim() || cleanedVariants[0]?.colorName || 'Naturel',
        colorHex: sanitizeHexColor(form.colorHex) || cleanedVariants[0]?.colorHex || '#E2E8F0',
        variants: cleanedVariants,
        slug: slugifyText(form.slug) || buildDefaultProductSlug(form.name, form.brand),
        metaTitle: form.metaTitle.trim() || buildDefaultMetaTitle(form.name, form.brand, form.volume),
        metaDescription:
          form.metaDescription.trim() ||
          buildDefaultMetaDescription(form.name, form.brand, form.description, form.volume),
        seoKeywords: parsedKeywordsList,
        imageAlt: form.imageAlt.trim() || buildDefaultImageAlt(form.name, form.brand, form.volume),
        noIndex: form.noIndex,
        ...(form.canonicalUrl.trim() ? { canonicalUrl: form.canonicalUrl.trim() } : {})
      };

      const ok = await onSubmit(payload);
      if (ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const titleCounterColor =
    seoChecks.titleLen === 0
      ? 'text-slate-400'
      : seoChecks.titleLen > 60
        ? 'text-amber-600 font-bold'
        : seoChecks.titleLen >= 25
          ? 'text-emerald-600 font-bold'
          : 'text-slate-500';

  const descCounterColor =
    seoChecks.descLen === 0
      ? 'text-slate-400'
      : seoChecks.descLen > 160
        ? 'text-amber-600 font-bold'
        : seoChecks.descLen >= 100
          ? 'text-emerald-600 font-bold'
          : 'text-slate-500';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/55 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70">
          <div className="min-w-0">
            <h3 className="font-bold text-base text-slate-900 truncate">
              {mode === 'create'
                ? 'Ajouter un article au catalogue'
                : `Modifier : ${initialProduct?.name || ''}`}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Renseignez les informations obligatoires de l’article puis optimisez son référencement SEO.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-slate-200/70 rounded-lg text-slate-500 shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-2 bg-white shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-2 ${
              activeTab === 'general'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Fiche Produit (Obligatoire)</span>
            {mandatoryIssues.length > 0 ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                {mandatoryIssues.length} manquant{mandatoryIssues.length > 1 ? 's' : ''}
              </span>
            ) : (
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('seo')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-2 ${
              activeTab === 'seo'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>SEO &amp; Google</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                seoChecks.score >= 4
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-blue-50 text-blue-700'
              }`}
            >
              {seoChecks.score}/{seoChecks.total}
            </span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {formError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div className="font-medium leading-relaxed">{formError}</div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 1: MANDATORY PRODUCT INFORMATION                         */}
            {/* ============================================================ */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nom du produit <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="Ex: Sérum Acide Hyaluronique Pur 30 ml"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Marque / Laboratoire <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                      placeholder="Ex: La Roche-Glow, Avène, Bioderma..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Catégorie <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value, subcategory: '' })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    >
                      {availableCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Sous-catégorie <span className="text-slate-400 font-normal">(optionnel)</span>
                    </label>
                    {availableSubcategories.length > 0 ? (
                      <select
                        value={form.subcategory}
                        onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      >
                        <option value="">Aucune sous-catégorie</option>
                        {availableSubcategories.map(sub => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={form.subcategory}
                        onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                        placeholder="Ex: Sérums, Crèmes hydratantes..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Code EAN / GTIN-13 <span className="text-rose-600">*</span></span>
                      {/^\d{8,14}$/.test(form.ean.replace(/\s+/g, '')) ? (
                        <span className="text-[10px] text-emerald-600 font-semibold">Format valide</span>
                      ) : (
                        <span className="text-[10px] text-slate-400">8 à 14 chiffres</span>
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.ean}
                      onChange={(e) => setForm({ ...form, ean: e.target.value.replace(/[^\d]/g, '').slice(0, 14) })}
                      placeholder="Ex: 3401360215891"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Prix TTC (€) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.1"
                      required
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Ancien prix barré (€) <span className="text-slate-400 font-normal">(optionnel)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.oldPrice}
                      onChange={(e) => setForm({ ...form, oldPrice: e.target.value })}
                      placeholder="Ex: 29.90"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Stock initial <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={form.stock}
                      onChange={(e) => setForm({ ...form, stock: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Volume / Contenance <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.volume}
                      onChange={(e) => setForm({ ...form, volume: e.target.value })}
                      placeholder="Ex: 50 ml, 60 gélules, 200 ml"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  {/* Mandatory Gross Weight for Colissimo / Chronopost */}
                  <div className="sm:col-span-2 p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5 text-blue-700" />
                        <span>Poids brut d’expédition (en grammes) <span className="text-rose-600">*</span></span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const est = estimateWeightGramsFromVolume(form.volume, 200);
                          setForm(prev => ({ ...prev, weightGrams: String(est) }));
                        }}
                        className="text-[11px] font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" /> Estimer depuis le volume ({form.volume || 'défaut'})
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          min="1"
                          max="30000"
                          step="1"
                          required
                          value={form.weightGrams}
                          onChange={(e) => setForm({ ...form, weightGrams: e.target.value })}
                          placeholder="Ex: 110 (flacon + produit)"
                          className="w-full pl-3 pr-10 py-2 bg-white border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                        <span className="absolute right-3 top-2 text-slate-400 font-bold text-xs">g</span>
                      </div>
                      {Number(form.weightGrams) > 0 && (
                        <span className="px-2.5 py-2 rounded-lg bg-white border border-blue-200 text-blue-900 font-mono font-bold text-xs whitespace-nowrap tabular-nums">
                          = {formatWeight(Number(form.weightGrams))}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Indiquez le poids total de l’article avec son flacon/boîte. Utilisé automatiquement pour calculer les frais de port Colissimo, Chronopost et Mondial Relay.
                    </p>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Forme galénique</label>
                    <input
                      type="text"
                      value={form.form}
                      onChange={(e) => setForm({ ...form, form: e.target.value })}
                      placeholder="Ex: Sérum fluide, Crème, Gélules végétales"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Présentation / Conditionnement</label>
                    <input
                      type="text"
                      value={form.presentation}
                      onChange={(e) => setForm({ ...form, presentation: e.target.value })}
                      placeholder="Ex: Flacon pipette verre 30 ml"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                {/* Variété, Modèle, Couleur & Déclinaisons (Maquillage / Formats / Teintes) */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                        <Palette className="w-4 h-4 text-blue-700" />
                        <span>Variété, Modèle, Couleur &amp; Déclinaisons (Maquillage / Teintes)</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Renseignez les attributs principaux et ajoutez autant de teintes, modèles ou variétés que nécessaire.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newVar: VariantDraft = {
                          id: `var-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                          variety: form.variety || 'Classique',
                          model: form.model || form.presentation || form.volume || 'Standard',
                          colorName: form.colorName || 'Beige Rosé 02',
                          colorHex: form.colorHex || '#EBBFA8',
                          price: form.price || '',
                          stock: '10',
                          image: '',
                          ean: '',
                          sku: ''
                        };
                        setForm(prev => ({
                          ...prev,
                          variants: [...prev.variants, newVar]
                        }));
                      }}
                      className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold text-[11px] rounded-lg inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ajouter une déclinaison / teinte</span>
                    </button>
                  </div>

                  {/* Base product attributes */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3 rounded-xl border border-slate-200">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Variété</label>
                      <input
                        type="text"
                        value={form.variety}
                        onChange={(e) => setForm({ ...form, variety: e.target.value })}
                        placeholder="Ex: Mat Velours, Teintée, Bio..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Modèle / Format</label>
                      <input
                        type="text"
                        value={form.model}
                        onChange={(e) => setForm({ ...form, model: e.target.value })}
                        placeholder="Ex: Stick 4 g, Compact, Flacon 30 ml..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Couleur / Teinte principale</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={sanitizeHexColor(form.colorHex) || '#EBBFA8'}
                          onChange={(e) => setForm({ ...form, colorHex: e.target.value.toUpperCase() })}
                          className="w-9 h-9 p-0.5 rounded-lg border border-slate-200 bg-white cursor-pointer shrink-0"
                          title="Choisir la couleur"
                        />
                        <input
                          type="text"
                          value={form.colorName}
                          onChange={(e) => setForm({ ...form, colorName: e.target.value })}
                          placeholder="Ex: Rose Nude, Beige 02..."
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                    </div>

                    {/* Quick color swatches */}
                    <div className="sm:col-span-3 flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                      <span className="text-[10px] font-semibold text-slate-500 mr-1">Nuancier rapide :</span>
                      {MAKEUP_COLOR_PRESETS.map(preset => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setForm(prev => ({ ...prev, colorName: preset.name, colorHex: preset.hex }))}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-[10px] font-medium text-slate-700 transition-colors"
                          title={`Appliquer ${preset.name}`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Multi-variants list */}
                  {form.variants.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-[11px] font-bold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                        <span>{form.variants.length} déclinaison(s) configurée(s)</span>
                        <span className="tabular-nums">
                          Stock cumulé : {form.variants.reduce((s, v) => s + (parseInt(v.stock, 10) || 0), 0)} u.
                        </span>
                      </div>

                      {form.variants.map((variant, vIdx) => (
                        <div key={variant.id} className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                              <span
                                className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                                style={{ backgroundColor: sanitizeHexColor(variant.colorHex) || '#E2E8F0' }}
                              />
                              <span>Variante #{vIdx + 1}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setForm(prev => ({
                                  ...prev,
                                  variants: prev.variants.filter((_, idx) => idx !== vIdx)
                                }));
                              }}
                              className="text-rose-600 hover:text-rose-800 p-1 rounded hover:bg-rose-50 inline-flex items-center gap-1 text-[11px] font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Supprimer
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Variété / Finition</label>
                              <input
                                type="text"
                                value={variant.variety}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm(prev => ({
                                    ...prev,
                                    variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, variety: val } : item)
                                  }));
                                }}
                                placeholder="Ex: Mat, Satiné, N°01..."
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Modèle</label>
                              <input
                                type="text"
                                value={variant.model}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm(prev => ({
                                    ...prev,
                                    variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, model: val } : item)
                                  }));
                                }}
                                placeholder="Ex: Stick 4 g, Tube 30 ml..."
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Couleur / Teinte</label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={sanitizeHexColor(variant.colorHex) || '#EBBFA8'}
                                  onChange={(e) => {
                                    const hex = e.target.value.toUpperCase();
                                    setForm(prev => ({
                                      ...prev,
                                      variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, colorHex: hex } : item)
                                    }));
                                  }}
                                  className="w-8 h-8 p-0.5 rounded-lg border border-slate-200 bg-white cursor-pointer shrink-0"
                                />
                                <input
                                  type="text"
                                  value={variant.colorName}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setForm(prev => ({
                                      ...prev,
                                      variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, colorName: val } : item)
                                    }));
                                  }}
                                  placeholder="Ex: Rose Nude"
                                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Code-barres / EAN</label>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={variant.ean}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm(prev => ({
                                    ...prev,
                                    variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, ean: val } : item)
                                  }));
                                }}
                                placeholder={form.ean || 'Ex: 3337875597388'}
                                className="w-full px-2.5 py-1.5 border border-blue-200 bg-blue-50/30 rounded-lg text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Stock variante</label>
                              <input
                                type="number"
                                min="0"
                                value={variant.stock}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm(prev => ({
                                    ...prev,
                                    variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, stock: val } : item)
                                  }));
                                }}
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Prix € (optionnel)</label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={variant.price}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm(prev => ({
                                    ...prev,
                                    variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, price: val } : item)
                                  }));
                                }}
                                placeholder={form.price || 'Prix base'}
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Réf / SKU (opt.)</label>
                              <input
                                type="text"
                                value={variant.sku}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm(prev => ({
                                    ...prev,
                                    variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, sku: val } : item)
                                  }));
                                }}
                                placeholder="Ex: TEINTE-02"
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Photo variante (opt.)</label>
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={variant.image}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setForm(prev => ({
                                      ...prev,
                                      variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, image: val } : item)
                                    }));
                                  }}
                                  placeholder="URL..."
                                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-[11px] font-mono"
                                />
                                <label className="p-1.5 bg-slate-100 hover:bg-blue-50 border border-slate-200 rounded-lg cursor-pointer shrink-0" title="Importer une photo pour cette teinte">
                                  <Upload className="w-3.5 h-3.5 text-blue-700" />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0];
                                      if (!f) return;
                                      setUploadingImage(true);
                                      try {
                                        const url = await uploadImageToServer(f);
                                        if (url) {
                                          setForm(prev => ({
                                            ...prev,
                                            variants: prev.variants.map((item, idx) => idx === vIdx ? { ...item, image: url } : item)
                                          }));
                                        }
                                      } finally {
                                        setUploadingImage(false);
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1 pt-1">
                            {MAKEUP_COLOR_PRESETS.slice(0, 8).map(preset => (
                              <button
                                key={preset.name}
                                type="button"
                                onClick={() => {
                                  setForm(prev => ({
                                    ...prev,
                                    variants: prev.variants.map((item, idx) =>
                                      idx === vIdx ? { ...item, colorName: preset.name, colorHex: preset.hex } : item
                                    )
                                  }));
                                }}
                                className="w-4 h-4 rounded-full border border-slate-300 hover:scale-110 transition-transform"
                                style={{ backgroundColor: preset.hex }}
                                title={preset.name}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Image upload + URL + Multi-images Gallery */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <label className="block font-bold text-slate-700">
                    Image principale &amp; Galerie additionnelle <span className="text-rose-600">*</span>
                  </label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {form.image ? (
                      <img
                        src={form.image}
                        alt={form.imageAlt || form.name || 'Aperçu produit'}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-lg object-contain p-1 border border-slate-200 bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex-1 space-y-2">
                      <label className="w-full py-2 px-3 border border-dashed border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-300 rounded-lg text-center font-semibold text-slate-700 cursor-pointer inline-flex items-center justify-center gap-2 transition-colors">
                        <Upload className="w-3.5 h-3.5 text-blue-700" />
                        <span>{uploadingImage ? 'Envoi & compression...' : 'Importer l’image principale (PNG, JPG, WEBP)'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingImage}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingImage(true);
                            try {
                              const url = await uploadImageToServer(f);
                              if (url) setForm(prev => ({ ...prev, image: url }));
                            } finally {
                              setUploadingImage(false);
                            }
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        value={form.image}
                        onChange={(e) => setForm({ ...form, image: e.target.value })}
                        placeholder="Ou URL image principale (https://... ou /uploads/...)"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-[11px] font-mono text-slate-600"
                      />
                    </div>
                  </div>

                  {/* Multiple Gallery Images */}
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700 text-xs">Photos secondaires (Galerie additionnelle)</span>
                      <label className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer inline-flex items-center gap-1">
                        <span>+ Ajouter des photos galerie</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length === 0) return;
                            setUploadingImage(true);
                            try {
                              const newUrls: string[] = [];
                              for (const file of files) {
                                const url = await uploadImageToServer(file);
                                if (url) newUrls.push(url);
                              }
                              if (newUrls.length > 0) {
                                setForm(prev => ({
                                  ...prev,
                                  galleryImages: [...prev.galleryImages, ...newUrls]
                                }));
                              }
                            } finally {
                              setUploadingImage(false);
                            }
                          }}
                        />
                      </label>
                    </div>

                    {form.galleryImages.length > 0 && (
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                        {form.galleryImages.map((imgUrl, gIdx) => (
                          <div key={gIdx} className="relative group aspect-square rounded-lg border border-slate-200 overflow-hidden bg-white">
                            <img src={imgUrl} alt={`Galerie ${gIdx + 1}`} className="w-full h-full object-contain p-1 bg-white" />
                            <button
                              type="button"
                              onClick={() => {
                                setForm(prev => ({
                                  ...prev,
                                  galleryImages: prev.galleryImages.filter((_, idx) => idx !== gIdx)
                                }));
                              }}
                              className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                              title="Supprimer cette photo"
                            >
                              <Trash2 className="w-4 h-4 text-rose-300" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Description clinique complète <span className="text-rose-600">*</span></span>
                    <span className={`text-[10px] ${form.description.trim().length >= 60 ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                      {form.description.trim().length} car. (recommandé ≥ 60)
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Décrivez les bienfaits, actifs principaux, type de peau ciblé et résultats cliniques..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* Usage */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Conseils d’utilisation &amp; posologie <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.usage}
                    onChange={(e) => setForm({ ...form, usage: e.target.value })}
                    placeholder="Ex: Appliquer matin et soir sur une peau propre et sèche, avant votre crème hydratante."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* INCI */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Formule INCI / Ingrédients <span className="text-slate-400 font-normal">(séparés par des virgules)</span>
                  </label>
                  <input
                    type="text"
                    value={form.ingredients}
                    onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
                    placeholder="Ex: Aqua, Sodium Hyaluronate, Glycerin, Niacinamide"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Labels &amp; Badges produit</label>
                  <div className="flex flex-wrap gap-2">
                    {PRODUCT_TAGS.map(tag => {
                      const active = form.tags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: SEO & GOOGLE REFERENCING                              */}
            {/* ============================================================ */}
            {activeTab === 'seo' && (
              <div className="space-y-5">
                {/* Auto-fill banner */}
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-blue-950 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-700" /> Assistant de remplissage SEO
                    </div>
                    <p className="text-[11px] text-blue-800/80 mt-0.5">
                      Générez automatiquement un slug propre, un Title (≤ 60 car.), une Meta Description (≤ 160 car.) et un texte Alt à partir de la fiche produit.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoFillSeo}
                    className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Auto-remplir le SEO
                  </button>
                </div>

                {/* Live Google SERP Preview */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-1 border-b border-slate-100">
                    <span className="inline-flex items-center gap-1.5">
                      <Search className="w-3 h-3 text-blue-600" /> Aperçu résultat Google (SERP)
                    </span>
                    {form.noIndex ? (
                      <span className="text-amber-700 inline-flex items-center gap-1">
                        <EyeOff className="w-3 h-3" /> Masqué de Google (noindex)
                      </span>
                    ) : (
                      <span className="text-emerald-700">Indexable + Schema.org Product</span>
                    )}
                  </div>
                  <div className="pt-1 space-y-1">
                    <div className="text-[11px] text-slate-600 truncate">
                      myrlan.com <span className="text-slate-400">› produit ›</span>{' '}
                      <span className="font-mono text-slate-800">{previewSlug}</span>
                    </div>
                    <div className="text-[16px] leading-snug font-medium text-[#1a0dab] truncate">
                      {effectiveMetaTitle}
                    </div>
                    <div className="text-[11px] text-emerald-700 font-medium">
                      {form.price ? `${Number(form.price || 0).toFixed(2)} €` : '—'} ·{' '}
                      {Number(form.stock) > 0 ? 'En stock' : 'Rupture de stock'}
                      {form.brand ? ` · ${form.brand}` : ''}
                    </div>
                    <p className="text-[12px] text-slate-600 leading-relaxed line-clamp-2">
                      {effectiveMetaDescription}
                    </p>
                  </div>
                </div>

                {/* Slug URL */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Slug URL personnalisé</span>
                    <button
                      type="button"
                      onClick={() => {
                        setForm(prev => ({ ...prev, slug: buildDefaultProductSlug(prev.name, prev.brand) }));
                        setSlugTouched(false);
                      }}
                      className="text-[11px] text-blue-700 hover:underline inline-flex items-center gap-1 font-semibold"
                    >
                      <RefreshCw className="w-3 h-3" /> Régénérer depuis le nom
                    </button>
                  </label>
                  <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/30">
                    <span className="px-3 py-2 bg-slate-100 text-slate-500 font-mono text-[11px] border-r border-slate-200 shrink-0">
                      /produit/
                    </span>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') });
                      }}
                      onBlur={() => setForm(prev => ({ ...prev, slug: slugifyText(prev.slug) }))}
                      placeholder="serum-acide-hyaluronique-pur-30ml"
                      className="w-full px-3 py-2 font-mono text-slate-800 focus:outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Utilisé dans l’URL publique et le fichier <span className="font-mono">/sitemap.xml</span>. Les anciens liens par ID restent compatibles.
                  </p>
                </div>

                {/* Meta Title */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Balise Title SEO (metaTitle)</span>
                    <span className={`text-[11px] tabular-nums ${titleCounterColor}`}>
                      {seoChecks.titleLen} / 60 car. {seoChecks.titleOk ? '✓ Optimal' : seoChecks.titleLen > 60 ? '· Trop long' : '· Recommandé 30–60'}
                    </span>
                  </label>
                  <input
                    type="text"
                    maxLength={70}
                    value={form.metaTitle}
                    onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                    placeholder={buildDefaultMetaTitle(form.name || 'Nom du produit', form.brand, form.volume)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* Meta Description */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Méta-description (metaDescription)</span>
                    <span className={`text-[11px] tabular-nums ${descCounterColor}`}>
                      {seoChecks.descLen} / 160 car. {seoChecks.descOk ? '✓ Optimal' : seoChecks.descLen > 160 ? '· Risque de troncature' : '· Recommandé 120–160'}
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    maxLength={170}
                    value={form.metaDescription}
                    onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                    placeholder={buildDefaultMetaDescription(form.name || 'Nom du produit', form.brand, form.description, form.volume)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* Image Alt */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Texte alternatif de l’image (balise alt)</span>
                    <span className="text-[10px] text-slate-400">Référencement Google Images &amp; accessibilité</span>
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={form.imageAlt}
                    onChange={(e) => setForm({ ...form, imageAlt: e.target.value })}
                    placeholder={buildDefaultImageAlt(form.name || 'Produit', form.brand, form.volume)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* SEO Keywords */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mots-clés SEO cibles <span className="text-slate-400 font-normal">(séparés par des virgules, max 15)</span>
                  </label>
                  <input
                    type="text"
                    value={form.seoKeywords}
                    onChange={(e) => setForm({ ...form, seoKeywords: e.target.value })}
                    placeholder="Ex: acide hyaluronique, sérum hydratant, soin visage anti-âge, parapharmacie"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                  {parsedKeywordsList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {parsedKeywordsList.map((kw, idx) => (
                        <span
                          key={`${kw}-${idx}`}
                          className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded text-[10px] font-medium"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Canonical URL */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    URL canonique personnalisée <span className="text-slate-400 font-normal">(optionnel — laisser vide par défaut)</span>
                  </label>
                  <input
                    type="text"
                    value={form.canonicalUrl}
                    onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
                    placeholder={`/produit/${previewSlug}`}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* Noindex toggle */}
                <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <div className="font-bold text-slate-800">Masquer aux moteurs de recherche (noindex)</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Exclut cet article de Google et du <span className="font-mono">sitemap.xml</span> (utile pour un brouillon ou produit arrêté).
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={form.noIndex}
                      onChange={(e) => setForm({ ...form, noIndex: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-300 rounded-full peer peer-checked:bg-amber-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"></div>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="text-[11px] text-slate-600 flex items-center gap-2">
              {mandatoryIssues.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <CheckCircle className="w-4 h-4" /> Fiche prête · SEO {seoChecks.score}/{seoChecks.total}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700 font-semibold">
                  <AlertTriangle className="w-4 h-4" /> {mandatoryIssues.length} champ{mandatoryIssues.length > 1 ? 's' : ''} obligatoire{mandatoryIssues.length > 1 ? 's' : ''} requis
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              {activeTab === 'general' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('seo')}
                  className="px-3.5 py-2 border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold rounded-lg text-xs inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" /> Configurer le SEO →
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-200/70 rounded-lg text-xs"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold rounded-lg text-xs shadow-sm transition-colors"
              >
                {submitting
                  ? 'Enregistrement...'
                  : mode === 'create'
                    ? 'Publier l’article'
                    : 'Enregistrer les modifications'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
