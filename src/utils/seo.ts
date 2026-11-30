import { Product } from '../types';

export function slugifyText(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80);
}

export function buildDefaultProductSlug(name: string, brand?: string): string {
  const base = slugifyText(name);
  if (base) return base;
  const fallback = slugifyText(`${brand || ''} produit`);
  return fallback || 'produit-myrlan';
}

export function buildDefaultMetaTitle(name: string, brand: string, volume?: string): string {
  const cleanName = name.trim();
  const cleanBrand = brand.trim();
  const cleanVol = (volume || '').trim();
  if (!cleanName) return 'Myrlan Parapharmacie';

  const withBrandAndVol = `${cleanName}${cleanVol ? ` ${cleanVol}` : ''}${cleanBrand ? ` – ${cleanBrand}` : ''} | Myrlan`;
  if (withBrandAndVol.length <= 60) return withBrandAndVol;

  const withBrand = `${cleanName}${cleanBrand ? ` – ${cleanBrand}` : ''} | Myrlan`;
  if (withBrand.length <= 60) return withBrand;

  const withSite = `${cleanName} | Myrlan`;
  if (withSite.length <= 60) return withSite;

  return `${cleanName.slice(0, 50).trim()}… | Myrlan`.slice(0, 60);
}

export function buildDefaultMetaDescription(
  name: string,
  brand: string,
  description: string,
  volume?: string
): string {
  const cleanDesc = description.replace(/\s+/g, ' ').trim();
  if (cleanDesc.length >= 90) {
    if (cleanDesc.length <= 160) return cleanDesc;
    const cut = cleanDesc.slice(0, 157);
    const lastSpace = cut.lastIndexOf(' ');
    return `${(lastSpace > 110 ? cut.slice(0, lastSpace) : cut).trim()}…`;
  }
  const intro = `Découvrez ${name.trim()}${volume ? ` (${volume.trim()})` : ''}${brand ? ` de ${brand.trim()}` : ''} sur Myrlan Parapharmacie.`;
  const full = cleanDesc ? `${intro} ${cleanDesc}` : `${intro} Livraison rapide et conseils de nos conseillers parapharmacie.`;
  if (full.length <= 160) return full;
  return `${full.slice(0, 157).trim()}…`;
}

export function buildDefaultImageAlt(name: string, brand?: string, volume?: string): string {
  const parts = [name.trim(), brand?.trim(), volume?.trim()].filter(Boolean);
  return parts.length > 0 ? `${parts.join(' – ')} | Myrlan Parapharmacie` : 'Produit Myrlan Parapharmacie';
}

export function getProductPath(product: Pick<Product, 'id' | 'slug'>): string {
  return `/produit/${encodeURIComponent(product.slug || product.id)}`;
}
