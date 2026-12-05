import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useShop } from '../context/ShopContext';
import { WebmasterConfig, WebmasterRedirect } from '../types';

type PublicWebmasterPayload = {
  siteTitle: string;
  siteDescription: string;
  canonicalBaseUrl: string;
  ogImageUrl: string;
  googleSiteVerification: string;
  bingSiteVerification: string;
  gaMeasurementId: string;
  enablePharmacyJsonLd: boolean;
  enableProductJsonLd: boolean;
  redirects: WebmasterRedirect[];
};

const ROUTE_SEO_META: Record<string, { title: string; description: string }> = {
  '/diagnostic': {
    title: 'Diagnostic Routine Peau & Bien-être Sur-Mesure | Myrlan',
    description: 'Répondez à 4 questions simples et obtenez votre routine dermo-cosmétique et bien-être recommandée par nos conseillers parapharmacie.'
  },
  '/routine': {
    title: 'Créateur de Routine Matin & Soir (-10% Pack) | Myrlan Parapharmacie',
    description: 'Composez votre routine visage ou bien-être étape par étape (3 produits ou plus) avec ordre d’application imprimable et remise automatique de -10%.'
  },
  '/click-collect-express': {
    title: 'Click & Collect Express sur Photo ou Liste à Draguignan | Myrlan',
    description: 'Prenez une photo de votre produit ou déposez votre liste : notre équipe à Draguignan prépare votre panier au comptoir en retrait express.'
  },
  '/rendez-vous': {
    title: 'Prendre Rendez-vous Conseil en Boutique ou Visio | Myrlan Parapharmacie',
    description: 'Réservez votre créneau en ligne pour un bilan dermo-cosmétique, conseil micronutrition, protection solaire ou maternité.'
  },
  '/marques': {
    title: 'Nos Marques & Laboratoires Partenaires | Myrlan Parapharmacie',
    description: 'Découvrez tous les laboratoires dermo-cosmétiques et marques bien-être sélectionnés par Myrlan Parapharmacie.'
  },
  '/promotions': {
    title: 'Promotions & Codes Promo Parapharmacie | Myrlan',
    description: 'Profitez des offres spéciales, remises immédiates et codes promo exclusifs sur vos soins de parapharmacie.'
  },
  '/conseils': {
    title: 'Conseils Beauté, Peau & Bien-être | Myrlan Parapharmacie',
    description: 'Guides pratiques, routines de soins et recommandations rédigés par nos spécialistes en dermo-cosmétique et micronutrition.'
  },
  '/a-propos': {
    title: 'À propos de Myrlan | Parapharmacie en Ligne',
    description: 'Découvrez Myrlan Parapharmacie, notre équipe de conseillers spécialisés et nos engagements qualité à Draguignan.'
  },
  '/contact': {
    title: 'Contact & Retrait Click & Collect | Myrlan Parapharmacie',
    description: 'Contactez nos conseillers par message ou tchat en direct, consultez nos horaires et notre point Click & Collect à Draguignan.'
  },
  '/cgv': {
    title: 'Conditions Générales de Vente | Myrlan Parapharmacie',
    description: 'Consultez les conditions générales de vente applicables aux commandes passées sur la parapharmacie Myrlan.'
  },
  '/livraison-retours': {
    title: 'Livraison & Retours | Myrlan Parapharmacie',
    description: 'Informations sur nos modes de livraison Colissimo, Chronopost, Mondial Relay, Click & Collect et retours sous 14 jours.'
  },
  '/confidentialite': {
    title: 'Politique de Confidentialité | Myrlan Parapharmacie',
    description: 'Protection de vos données personnelles et gestion des cookies sur la parapharmacie en ligne Myrlan.'
  },
  '/mentions-legales': {
    title: 'Mentions Légales | Myrlan Parapharmacie',
    description: 'Mentions légales, informations réglementaires et coordonnées de Myrlan Parapharmacie à Draguignan.'
  }
};

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(id: string, payload: object | null) {
  const existing = document.getElementById(id);
  if (!payload) {
    if (existing) existing.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.id = id;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(payload);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export const SeoHeadManager: React.FC = () => {
  const { currentPath, selectedProductForDetail, navigate, customPages } = useShop();
  const [config, setConfig] = useState<PublicWebmasterPayload | null>(null);

  useEffect(() => {
    fetch('/api/webmaster/public')
      .then(res => res.json())
      .then((data: PublicWebmasterPayload) => {
        if (data && data.siteTitle) setConfig(data);
      })
      .catch(() => {});

    const socket = io();
    socket.on('webmaster-updated', (updated: WebmasterConfig) => {
      if (updated && updated.siteTitle) {
        setConfig({
          siteTitle: updated.siteTitle,
          siteDescription: updated.siteDescription,
          canonicalBaseUrl: updated.canonicalBaseUrl,
          ogImageUrl: updated.ogImageUrl,
          googleSiteVerification: updated.googleSiteVerification,
          bingSiteVerification: updated.bingSiteVerification,
          gaMeasurementId: updated.gaMeasurementId,
          enablePharmacyJsonLd: updated.enablePharmacyJsonLd,
          enableProductJsonLd: updated.enableProductJsonLd,
          redirects: (updated.redirects || []).filter(r => r.active)
        });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Client-side SPA redirect enforcement (never intercept /admin)
  useEffect(() => {
    if (currentPath === '/admin' || !config?.redirects?.length) return;
    const match = config.redirects.find(r => r.active && r.fromPath === currentPath);
    if (match && match.toPath.startsWith('/') && !match.toPath.startsWith('//') && match.toPath !== currentPath) {
      navigate(match.toPath);
    }
  }, [currentPath, config, navigate]);

  // Update <head> metadata, OpenGraph, Verification tags, GA4, and Schema.org JSON-LD
  useEffect(() => {
    if (currentPath === '/admin') {
      document.title = 'Espace Administrateur | Myrlan Parapharmacie';
      upsertMetaTag('name', 'robots', 'noindex, nofollow');
      upsertJsonLd('myrlan-jsonld-product', null);
      return;
    }
    if (!config) return;

    const baseOrigin =
      config.canonicalBaseUrl && /^https?:\/\//.test(config.canonicalBaseUrl)
        ? config.canonicalBaseUrl.replace(/\/+$/, '')
        : window.location.origin;

    let canonicalUrl = `${baseOrigin}${currentPath === '/' ? '/' : currentPath}`;
    const routeMeta = ROUTE_SEO_META[currentPath];

    let pageTitle = config.siteTitle;
    let pageDescription = config.siteDescription;
    let ogType = 'website';
    let ogImage = config.ogImageUrl
      ? (config.ogImageUrl.startsWith('/') ? `${baseOrigin}${config.ogImageUrl}` : config.ogImageUrl)
      : '';
    let ogImageAlt = config.siteTitle;
    let keywordsContent = '';
    let robotsContent = 'index, follow';

    if (currentPath.startsWith('/produit/') && selectedProductForDetail) {
      pageTitle = selectedProductForDetail.metaTitle?.trim()
        || `${selectedProductForDetail.name} · ${selectedProductForDetail.brand} | Myrlan`;
      pageDescription = selectedProductForDetail.metaDescription?.trim()
        || selectedProductForDetail.description.slice(0, 160);
      ogType = 'product';
      ogImageAlt = selectedProductForDetail.imageAlt?.trim() || selectedProductForDetail.name;
      if (selectedProductForDetail.image) {
        ogImage = selectedProductForDetail.image.startsWith('/')
          ? `${baseOrigin}${selectedProductForDetail.image}`
          : selectedProductForDetail.image;
      }
      if (Array.isArray(selectedProductForDetail.seoKeywords) && selectedProductForDetail.seoKeywords.length > 0) {
        keywordsContent = selectedProductForDetail.seoKeywords.join(', ');
      }
      if (selectedProductForDetail.noIndex) {
        robotsContent = 'noindex, nofollow';
      }
      if (selectedProductForDetail.canonicalUrl?.trim()) {
        const customCanonical = selectedProductForDetail.canonicalUrl.trim();
        canonicalUrl = customCanonical.startsWith('/')
          ? `${baseOrigin}${customCanonical}`
          : customCanonical;
      } else {
        canonicalUrl = `${baseOrigin}/produit/${encodeURIComponent(selectedProductForDetail.slug || selectedProductForDetail.id)}`;
      }
    } else {
      const matchedPage =
        currentPath !== '/'
          ? customPages.find(
              p => p.published && (currentPath === `/${p.slug}` || currentPath === `/page/${p.slug}`)
            )
          : undefined;
      if (matchedPage) {
        pageTitle = `${matchedPage.title} | Myrlan Parapharmacie`;
        if (matchedPage.metaDescription?.trim()) {
          pageDescription = matchedPage.metaDescription.trim();
        }
      } else if (routeMeta) {
        pageTitle = routeMeta.title;
        pageDescription = routeMeta.description;
      }
    }

    document.title = pageTitle;
    upsertMetaTag('name', 'description', pageDescription);
    upsertMetaTag('name', 'keywords', keywordsContent);
    upsertMetaTag('name', 'robots', robotsContent);
    upsertMetaTag('property', 'og:type', ogType);
    upsertMetaTag('property', 'og:title', pageTitle);
    upsertMetaTag('property', 'og:description', pageDescription);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:site_name', 'Myrlan Parapharmacie');
    upsertMetaTag('property', 'og:image', ogImage);
    upsertMetaTag('property', 'og:image:alt', ogImageAlt);
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', pageTitle);
    upsertMetaTag('name', 'twitter:description', pageDescription);
    upsertMetaTag('name', 'twitter:image', ogImage);
    upsertLinkCanonical(canonicalUrl);

    // Search engine verification meta tags
    upsertMetaTag('name', 'google-site-verification', config.googleSiteVerification);
    upsertMetaTag('name', 'msvalidate.01', config.bingSiteVerification);

    // Schema.org HealthAndBeautyBusiness (Parapharmacie) JSON-LD
    if (config.enablePharmacyJsonLd) {
      upsertJsonLd('myrlan-jsonld-pharmacy', {
        '@context': 'https://schema.org',
        '@type': 'HealthAndBeautyBusiness',
        name: 'Myrlan Parapharmacie',
        description: config.siteDescription,
        url: baseOrigin,
        address: {
          '@type': 'PostalAddress',
          streetAddress: '6 boulevard Général Leclerc',
          addressLocality: 'Draguignan',
          postalCode: '83300',
          addressCountry: 'FR'
        },
        telephone: '+33478004218'
      });
    } else {
      upsertJsonLd('myrlan-jsonld-pharmacy', null);
    }

    // Schema.org Product JSON-LD on product detail route
    if (config.enableProductJsonLd && currentPath.startsWith('/produit/') && selectedProductForDetail) {
      upsertJsonLd('myrlan-jsonld-product', {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: selectedProductForDetail.name,
        url: canonicalUrl,
        image: ogImage || undefined,
        description: selectedProductForDetail.metaDescription || selectedProductForDetail.description,
        category: selectedProductForDetail.category,
        ...(keywordsContent ? { keywords: keywordsContent } : {}),
        sku: selectedProductForDetail.id,
        gtin13: selectedProductForDetail.ean,
        brand: {
          '@type': 'Brand',
          name: selectedProductForDetail.brand
        },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'EUR',
          price: selectedProductForDetail.price.toFixed(2),
          itemCondition: 'https://schema.org/NewCondition',
          availability: selectedProductForDetail.stock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock'
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: selectedProductForDetail.rating,
          reviewCount: selectedProductForDetail.reviewsCount
        }
      });
    } else {
      upsertJsonLd('myrlan-jsonld-product', null);
    }
  }, [config, currentPath, selectedProductForDetail, customPages]);

  // Optional Google Analytics / Tag Manager injection (strict ID validation, skipped on /admin)
  useEffect(() => {
    const gaId = currentPath === '/admin' ? '' : (config?.gaMeasurementId?.trim() || '');
    const existingScript = document.getElementById('myrlan-ga-script');
    const existingInit = document.getElementById('myrlan-ga-init');

    if (!gaId || !/^(G|GT|GTM)-[A-Z0-9]{4,16}$/.test(gaId)) {
      if (existingScript) existingScript.remove();
      if (existingInit) existingInit.remove();
      return;
    }

    if (!existingScript || existingScript.getAttribute('data-ga-id') !== gaId) {
      if (existingScript) existingScript.remove();
      if (existingInit) existingInit.remove();

      if (gaId.startsWith('GTM-')) {
        const initScript = document.createElement('script');
        initScript.id = 'myrlan-ga-init';
        initScript.setAttribute('data-ga-id', gaId);
        initScript.textContent = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.id='myrlan-ga-script';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(i);j.setAttribute('data-ga-id',i);f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gaId)});`;
        document.head.appendChild(initScript);
      } else {
        const script = document.createElement('script');
        script.id = 'myrlan-ga-script';
        script.async = true;
        script.setAttribute('data-ga-id', gaId);
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
        document.head.appendChild(script);

        const initScript = document.createElement('script');
        initScript.id = 'myrlan-ga-init';
        initScript.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)});`;
        document.head.appendChild(initScript);
      }
    }
  }, [config?.gaMeasurementId, currentPath]);

  return null;
};
