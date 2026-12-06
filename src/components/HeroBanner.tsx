import React, { useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Truck,
  RefreshCw,
  Award,
  ArrowRight,
  Calendar,
  Leaf,
  Headphones,
  FlaskConical,
  Gem
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { DesignConfig } from '../types';
import { getHeroThemePreset } from '../data/heroThemes';

const HERO_STORE_PHOTO = '/assets/aistudio/PHOTO-2026-12-03-16-08-38_7642ca0b.jpg';

interface HeroBannerProps {
  previewConfig?: DesignConfig;
  isPreview?: boolean;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ previewConfig, isPreview = false }) => {
  const { navigate, designConfig, setIsChatOpen } = useShop();
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [activeSlide, setActiveSlide] = useState<number>(0);

  const activeConfig = previewConfig || designConfig;
  const preset = getHeroThemePreset(activeConfig.activeHeroId);
  const useAquaticEditorialHero = !isPreview && preset.id === 'officine_navy';

  const badgeText = activeConfig.customBadge?.trim() || 'Myrlan Parapharmacie';
  const customTitle = activeConfig.customTitle?.trim();
  const subtitleText = activeConfig.customSubtitle?.trim() || preset.subtitle;
  const primaryCtaText = activeConfig.customPrimaryCtaLabel?.trim() || preset.primaryCtaLabel;
  const showTrustBar = activeConfig.showTrustBar !== false;

  if (useAquaticEditorialHero) {
    const slides = [
      {
        kicker: activeConfig.customBadge?.trim() || 'Myrlan Parapharmacie',
        titleMain: customTitle || 'Prenez soin de vous',
        titleAccent: customTitle ? '' : 'au quotidien',
        subtitle:
          activeConfig.customSubtitle?.trim() ||
          'Une large sélection de produits parapharmaceutiques pour toute la famille, au meilleur prix.',
        ctaLabel: activeConfig.customPrimaryCtaLabel?.trim() || 'Découvrir notre sélection',
        onCta: () => {
          const catalogElem = document.getElementById('catalog-section');
          catalogElem?.scrollIntoView({ behavior: 'smooth' });
        }
      },
      {
        kicker: 'Diagnostic Peau & Bien-être',
        titleMain: 'Votre routine beauté',
        titleAccent: 'sur-mesure',
        subtitle:
          'Répondez à quelques questions pour recevoir une sélection personnalisée adaptée à votre type de peau et vos besoins.',
        ctaLabel: 'Lancer mon diagnostic',
        onCta: () => navigate('/diagnostic')
      },
      {
        kicker: 'Parapharmacie Draguignan',
        titleMain: 'Des conseils d’experts',
        titleAccent: 'à votre écoute',
        subtitle:
          'Échangez avec notre équipe, réservez un rendez-vous conseil ou préparez votre commande en Click & Collect.',
        ctaLabel: 'Prendre rendez-vous',
        onCta: () => navigate('/rendez-vous')
      }
    ];

    const currentSlide = slides[activeSlide] || slides[0];

    return (
      <section aria-label="Présentation principale" className="w-full relative">
        {/* Full-bleed Bright Aquatic Pharmacy Hero */}
        <div className="relative w-full overflow-hidden bg-gradient-to-r from-[#EEF7FE] via-[#F4FAFF] to-[#CBE8FA] border-b border-sky-100/80">
          {/* Background Real Myrlan Store Photo (softly transparent so text stays crystal clear) */}
          {!imgFailed['aquatic'] && (
            <img
              src={HERO_STORE_PHOTO}
              alt="Intérieur de la parapharmacie Myrlan Dermo-Cosmétique à Draguignan"
              width={1600}
              height={900}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(prev => ({ ...prev, aquatic: true }))}
              className="absolute inset-0 w-full h-full object-cover object-center lg:object-[68%_45%] opacity-40 sm:opacity-50 lg:opacity-60 select-none pointer-events-none"
            />
          )}

          {/* Smooth luminous scrim guaranteeing high-contrast navy copy on the left while letting the store show through on the right */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#EEF7FE] via-[#F2F9FF]/95 sm:via-[#F2F9FF]/88 lg:via-[#F2F9FF]/72 to-[#E8F4FD]/20 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
            <div className="max-w-xl space-y-5">
              {/* Editorial kicker with short horizontal rule */}
              <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold text-[#0B3568] tracking-wide">
                <span className="w-7 h-[2px] bg-[#0B3568]/60 rounded-full" aria-hidden="true" />
                <span>{currentSlide.kicker}</span>
              </div>

              {/* Balanced Display Headline with Italic Serif Accent */}
              <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-[#0A2A5E] tracking-tight leading-[1.06] [text-wrap:balance]">
                <span className="block">{currentSlide.titleMain}</span>
                {currentSlide.titleAccent && (
                  <span
                    className="block italic font-semibold text-[#1677CE] mt-1"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {currentSlide.titleAccent}
                  </span>
                )}
              </h1>

              {/* Subtitle */}
              <p className="text-sm sm:text-base text-[#1E3A5F]/90 max-w-md leading-relaxed font-medium">
                {currentSlide.subtitle}
              </p>

              {/* Primary CTA */}
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={currentSlide.onCta}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] text-white text-sm font-bold rounded-full shadow-md shadow-blue-900/20 transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>

              {/* 3 Slider Dots */}
              <div className="flex items-center gap-2 pt-2" role="tablist" aria-label="Diapositives d'accueil">
                {slides.map((slide, index) => (
                  <button
                    key={slide.kicker}
                    type="button"
                    role="tab"
                    aria-selected={activeSlide === index}
                    aria-label={`Afficher : ${slide.kicker}`}
                    onClick={() => setActiveSlide(index)}
                    className={`h-2.5 rounded-full transition-all ${
                      activeSlide === index
                        ? 'w-2.5 bg-[#1677CE]'
                        : 'w-2.5 bg-[#0B3568]/20 hover:bg-[#0B3568]/40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Overlapping Floating 5-Column Trust Bar */}
        {showTrustBar && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 -mt-8 sm:-mt-10 relative z-20">
            <div className="bg-white rounded-2xl shadow-lg shadow-blue-950/[0.07] border border-sky-100/90 px-3 sm:px-5 py-4 sm:py-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-4 gap-x-2 lg:gap-0 lg:divide-x divide-slate-100">
                <div className="flex items-center justify-center gap-3 px-2 lg:px-4">
                  <Leaf className="w-6 h-6 text-[#0B3568] shrink-0 stroke-[1.75]" />
                  <div className="leading-tight">
                    <div className="text-xs sm:text-[13px] font-bold text-[#0A2A5E]">Produits</div>
                    <div className="text-[11px] sm:text-xs text-slate-600">de qualité</div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3 px-2 lg:px-4">
                  <ShieldCheck className="w-6 h-6 text-[#0B3568] shrink-0 stroke-[1.75]" />
                  <div className="leading-tight">
                    <div className="text-xs sm:text-[13px] font-bold text-[#0A2A5E]">Paiement</div>
                    <div className="text-[11px] sm:text-xs text-slate-600">100% sécurisé</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsChatOpen(true)}
                  className="flex items-center justify-center gap-3 px-2 lg:px-4 text-left hover:opacity-80 transition-opacity"
                >
                  <Headphones className="w-6 h-6 text-[#0B3568] shrink-0 stroke-[1.75]" />
                  <div className="leading-tight">
                    <div className="text-xs sm:text-[13px] font-bold text-[#0A2A5E]">Service client</div>
                    <div className="text-[11px] sm:text-xs text-slate-600">à votre écoute</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/diagnostic')}
                  className="flex items-center justify-center gap-3 px-2 lg:px-4 text-left hover:opacity-80 transition-opacity"
                >
                  <FlaskConical className="w-6 h-6 text-[#0B3568] shrink-0 stroke-[1.75]" />
                  <div className="leading-tight">
                    <div className="text-xs sm:text-[13px] font-bold text-[#0A2A5E]">Conseils</div>
                    <div className="text-[11px] sm:text-xs text-slate-600">personnalisés</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/marques')}
                  className="col-span-2 sm:col-span-1 flex items-center justify-center gap-3 px-2 lg:px-4 text-left hover:opacity-80 transition-opacity"
                >
                  <Gem className="w-6 h-6 text-[#0B3568] shrink-0 stroke-[1.75]" />
                  <div className="leading-tight">
                    <div className="text-xs sm:text-[13px] font-bold text-[#0A2A5E]">Marques</div>
                    <div className="text-[11px] sm:text-xs text-slate-600">prestigieuses</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  const isImgBroken = Boolean(imgFailed[preset.id]);

  return (
    <section
      aria-label="Présentation principale"
      className={`${preset.containerClass} relative overflow-hidden rounded-2xl sm:rounded-3xl transition-colors duration-300`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 lg:py-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Copy Column */}
          <div className="lg:col-span-7 space-y-5 text-center lg:text-left min-w-0">
            <div className={`inline-flex items-center gap-2 text-xs font-semibold tracking-wide ${preset.badgeClass}`}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{badgeText}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-black tracking-tight leading-[1.08] [text-wrap:balance]">
              {customTitle ? (
                <span>{customTitle}</span>
              ) : (
                <>
                  {preset.titlePrefix}{' '}
                  <span className={preset.highlightClass}>{preset.titleHighlight}</span>
                </>
              )}
            </h1>

            <p className={`text-base sm:text-lg max-w-2xl mx-auto lg:mx-0 leading-relaxed ${preset.subtitleClass}`}>
              {subtitleText}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!isPreview) navigate('/diagnostic');
                }}
                className={`px-5 py-3 font-bold text-sm rounded-xl transition-transform duration-150 hover:-translate-y-0.5 inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${preset.primaryBtnClass}`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{primaryCtaText}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isPreview) navigate('/rendez-vous');
                }}
                className={`px-4 py-3 font-semibold text-sm rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${preset.secondaryBtnClass}`}
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>{preset.secondaryCtaLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isPreview) return;
                  const catalogElem = document.getElementById('catalog-section');
                  catalogElem?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`px-4 py-3 font-semibold text-sm rounded-xl transition-colors whitespace-nowrap shrink-0 ${preset.tertiaryBtnClass}`}
              >
                Explorer le catalogue
              </button>
            </div>
          </div>

          {/* Showcase Media Column */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-md">
              <div className={`rounded-3xl overflow-hidden ${preset.frameBorderClass}`}>
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-800/30">
                  {isImgBroken ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-800 to-slate-900 text-white">
                      <ShieldCheck className="w-10 h-10 mb-2 opacity-80" />
                      <span className="text-sm font-bold">{preset.cardTitle}</span>
                      <span className="text-xs opacity-75 mt-1">{preset.cardKicker}</span>
                    </div>
                  ) : (
                    <img
                      src={preset.image}
                      alt={preset.imageAlt}
                      width={800}
                      height={600}
                      fetchPriority="high"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(prev => ({ ...prev, [preset.id]: true }))}
                      className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-105"
                    />
                  )}
                  <div className={`absolute inset-0 ${preset.scrimClass} flex flex-col justify-end p-5 sm:p-6 space-y-1.5`}>
                    <div className={`text-xs font-bold tracking-wide ${preset.cardKickerClass}`}>
                      {preset.cardKicker}
                    </div>
                    <h2 className="text-xl font-black text-white tracking-tight">
                      {preset.cardTitle}
                    </h2>
                    {preset.cardMeta && (
                      <p className={`text-xs ${preset.cardMetaClass}`}>
                        {preset.cardMeta}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Badges Strip */}
        {showTrustBar && (
          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 mt-10 sm:mt-14 pt-8 sm:pt-10 ${preset.trustDividerClass}`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${preset.trustIconBoxClass}`}>
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-bold text-sm ${preset.trustTitleClass}`}>Livraison Express</h3>
                <p className={`text-xs ${preset.trustTextClass}`}>Expédié en 24h ouvrées</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${preset.trustIconBoxClass}`}>
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-bold text-sm ${preset.trustTitleClass}`}>Paiement Sécurisé</h3>
                <p className={`text-xs ${preset.trustTextClass}`}>CB, PayPal, Apple Pay, Mobile</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${preset.trustIconBoxClass}`}>
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-bold text-sm ${preset.trustTitleClass}`}>Produits Officiels</h3>
                <p className={`text-xs ${preset.trustTextClass}`}>100% laboratoires certifiés</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${preset.trustIconBoxClass}`}>
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-bold text-sm ${preset.trustTitleClass}`}>Retours Gratuits</h3>
                <p className={`text-xs ${preset.trustTextClass}`}>Sous 14 jours garantis</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
