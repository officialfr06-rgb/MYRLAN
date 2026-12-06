import { Product, ProductVariant } from '../types';

export interface MakeupColorPreset {
  name: string;
  hex: string;
}

export const MAKEUP_COLOR_PRESETS: MakeupColorPreset[] = [
  { name: 'Porcelaine 01', hex: '#F7DFCF' },
  { name: 'Beige Rosé 02', hex: '#EBBFA8' },
  { name: 'Beige Doré 03', hex: '#D8A47F' },
  { name: 'Miel Ambré 04', hex: '#B97D56' },
  { name: 'Caramel 05', hex: '#8F5738' },
  { name: 'Rose Nude', hex: '#D99392' },
  { name: 'Bois de Rose', hex: '#B56368' },
  { name: 'Corail Velours', hex: '#E06954' },
  { name: 'Rouge Satin', hex: '#B92434' },
  { name: 'Prune Intense', hex: '#752D46' },
  { name: 'Transparent / Incolore', hex: '#F1F5F9' },
  { name: 'Blanc Nacré', hex: '#FAF8F4' }
];

export function sanitizeHexColor(hex?: string): string | undefined {
  const raw = String(hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw) || /^#[0-9a-fA-F]{3}$/.test(raw)) {
    return raw.toUpperCase();
  }
  return undefined;
}

export function getDefaultVariant(product: Product): ProductVariant | undefined {
  if (!Array.isArray(product.variants) || product.variants.length === 0) {
    return undefined;
  }
  return product.variants.find(v => Number(v.stock || 0) > 0) || product.variants[0];
}

export function getEffectiveProductPrice(product: Product, variant?: ProductVariant): number {
  if (variant && typeof variant.price === 'number' && !Number.isNaN(variant.price) && variant.price > 0) {
    return variant.price;
  }
  return Number(product.price || 0);
}

export function getEffectiveProductStock(product: Product, variant?: ProductVariant): number {
  if (variant) {
    return Math.max(0, Number(variant.stock || 0));
  }
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0);
  }
  return Math.max(0, Number(product.stock || 0));
}

export function getEffectiveProductImage(product: Product, variant?: ProductVariant): string {
  if (variant && variant.image && variant.image.trim()) {
    return variant.image.trim();
  }
  return product.image;
}

export function getEffectiveProductEan(
  product?: Partial<Product>,
  variant?: Partial<ProductVariant>
): string {
  const varEan = String(variant?.ean || '').trim();
  if (varEan) return varEan;
  const varSku = String(variant?.sku || '').trim();
  if (varSku) return varSku;
  return String(product?.ean || '').trim();
}

export function getCartLineKey(productId: string, variantId?: string): string {
  return variantId ? `${productId}::${variantId}` : productId;
}

export function getVariantAttributes(
  product?: Partial<Product>,
  variant?: Partial<ProductVariant>
): {
  variety: string;
  model: string;
  colorName: string;
  colorHex?: string;
} {
  const variety = String(variant?.variety || product?.variety || '').trim();
  const model = String(variant?.model || product?.model || '').trim();
  const colorName = String(variant?.colorName || product?.colorName || '').trim();
  const colorHex = sanitizeHexColor(variant?.colorHex || product?.colorHex);
  return { variety, model, colorName, colorHex };
}

export function formatVariantInlineLabel(
  product?: Partial<Product>,
  variant?: Partial<ProductVariant>
): string {
  const { variety, model, colorName } = getVariantAttributes(product, variant);
  const parts: string[] = [];
  if (variety) parts.push(`Variété : ${variety}`);
  if (model) parts.push(`Modèle : ${model}`);
  if (colorName) parts.push(`Couleur : ${colorName}`);
  return parts.join(' • ');
}

export function buildDefaultAttributesForProduct(p: Partial<Product>): {
  variety: string;
  model: string;
  colorName: string;
  colorHex: string;
} {
  const cat = String(p.category || '').toLowerCase();
  const form = String(p.form || '').toLowerCase();
  const presentation = String(p.presentation || '').trim();
  const volume = String(p.volume || p.contenance || '').trim();

  let variety = String(p.variety || '').trim();
  if (!variety) {
    if (cat.includes('solaire')) variety = 'Haute Protection UV';
    else if (cat.includes('maquillage') || cat.includes('teint')) variety = 'Fini Naturel Satiné';
    else if (cat.includes('complément')) variety = 'Cure Nutritionnelle';
    else if (cat.includes('bébé')) variety = 'Formule Pédiatrique Douce';
    else if (cat.includes('cheveux') || cat.includes('cuir chevelu')) variety = 'Soin Capillaire Ciblé';
    else if (cat.includes('confort') || cat.includes('bien-être')) variety = 'Formule Bien-Être Ciblée';
    else if (cat.includes('bio')) variety = 'Extrait Botanique Pur';
    else if (cat.includes('corps')) variety = 'Soin Quotidien';
    else if (cat.includes('hygiène')) variety = 'Tolérance Optimale';
    else variety = 'Formule Dermo-Active';
  }

  let model = String(p.model || '').trim();
  if (!model) {
    if (presentation && volume && !presentation.toLowerCase().includes(volume.toLowerCase())) {
      model = `${presentation} (${volume})`;
    } else {
      model = presentation || (volume ? `Format ${volume}` : 'Modèle Standard');
    }
  }

  let colorName = String(p.colorName || '').trim();
  let colorHex = sanitizeHexColor(p.colorHex) || '';
  if (!colorName) {
    if (form.includes('invisible') || form.includes('limpide') || form.includes('aqueux') || form.includes('solution')) {
      colorName = 'Transparent / Incolore';
      colorHex = colorHex || '#F1F5F9';
    } else if (form.includes('huile') || cat.includes('solaire')) {
      colorName = 'Doré Naturel';
      colorHex = colorHex || '#E6C29F';
    } else if (form.includes('lait') || form.includes('crème') || form.includes('émulsion')) {
      colorName = 'Blanc Nacré';
      colorHex = colorHex || '#FAF8F4';
    } else {
      colorName = 'Naturel';
      colorHex = colorHex || '#E2E8F0';
    }
  } else if (!colorHex) {
    colorHex = '#E2E8F0';
  }

  return { variety, model, colorName, colorHex };
}
