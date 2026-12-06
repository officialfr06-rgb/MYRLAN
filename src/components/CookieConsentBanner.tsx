import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, Check, X } from 'lucide-react';
import { useShop } from '../context/ShopContext';

export const COOKIE_CONSENT_STORAGE_KEY = 'myrlan_cookies_consent_v1';
export const COOKIE_PREFS_STORAGE_KEY = 'myrlan_cookies_prefs';
const COOKIE_CONSENT_NAME = 'myrlan_rgpd_consent';
const CONSENT_TTL_DAYS = 180; // 6 months (recommandation CNIL)
export const COOKIE_CONSENT_EVENT = 'myrlan:cookie-consent-updated';

export interface CookieConsentRecord {
  decided: boolean;
  status: 'accepted' | 'refused' | 'custom';
  analytics: boolean;
  personalization: boolean;
  updatedAt: string;
  expiresAt: number;
}

function hasBrowserConsentCookie(): boolean {
  try {
    return document.cookie
      .split(';')
      .some(entry => entry.trim().startsWith(`${COOKIE_CONSENT_NAME}=1`));
  } catch {
    return false;
  }
}

export function hasValidCookieConsent(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CookieConsentRecord>;
      if (parsed && parsed.decided === true) {
        if (!parsed.expiresAt || Number(parsed.expiresAt) > Date.now()) {
          return true;
        }
      }
    }
  } catch {
    // Fallback to browser cookie check below
  }
  return hasBrowserConsentCookie();
}

export function saveCookieConsentPreferences(
  prefs: { analytics: boolean; personalization: boolean },
  status: 'accepted' | 'refused' | 'custom'
): void {
  if (typeof window === 'undefined') return;
  const maxAgeSeconds = CONSENT_TTL_DAYS * 24 * 60 * 60;
  const record: CookieConsentRecord = {
    decided: true,
    status,
    analytics: Boolean(prefs.analytics),
    personalization: Boolean(prefs.personalization),
    updatedAt: new Date().toISOString(),
    expiresAt: Date.now() + maxAgeSeconds * 1000
  };

  try {
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(record));
    window.localStorage.setItem(
      COOKIE_PREFS_STORAGE_KEY,
      JSON.stringify({ analytics: record.analytics, personalization: record.personalization })
    );
  } catch {
    // Ignore storage quota / private mode errors; browser cookie still persists choice
  }

  try {
    const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${COOKIE_CONSENT_NAME}=1; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie errors
  }

  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: record }));
}

export const CookieConsentBanner: React.FC = () => {
  const { navigate, currentPath } = useShop();
  const [visible, setVisible] = useState<boolean>(() => !hasValidCookieConsent());
  const [showCustomize, setShowCustomize] = useState<boolean>(false);
  const [analytics, setAnalytics] = useState<boolean>(true);
  const [personalization, setPersonalization] = useState<boolean>(true);

  useEffect(() => {
    const onUpdated = () => setVisible(false);
    const onStorage = (e: StorageEvent) => {
      if (e.key === COOKIE_CONSENT_STORAGE_KEY && hasValidCookieConsent()) {
        setVisible(false);
      }
    };
    window.addEventListener(COOKIE_CONSENT_EVENT, onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  if (!visible || currentPath === '/admin') return null;

  const handleAcceptAll = () => {
    saveCookieConsentPreferences({ analytics: true, personalization: true }, 'accepted');
    setVisible(false);
  };

  const handleRefuseAll = () => {
    saveCookieConsentPreferences({ analytics: false, personalization: false }, 'refused');
    setVisible(false);
  };

  const handleSaveCustom = () => {
    saveCookieConsentPreferences({ analytics, personalization }, 'custom');
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Gestion des cookies RGPD"
      className="fixed bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 z-[60] print:hidden animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="max-w-5xl mx-auto bg-white/98 backdrop-blur-md border border-sky-200/90 rounded-2xl shadow-2xl shadow-blue-950/15 overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Notice copy */}
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EDF5FD] text-[#0B3568] flex items-center justify-center shrink-0 mt-0.5">
              <Cookie className="w-5 h-5" />
            </div>
            <div className="space-y-1 text-xs sm:text-[13px] text-slate-600 leading-relaxed min-w-0">
              <div className="font-extrabold text-[#0A2A5E] text-sm flex items-center gap-1.5">
                <span>Respect de votre vie privée (RGPD)</span>
              </div>
              <p>
                Myrlan utilise des cookies strictement nécessaires au fonctionnement du panier et de votre compte, ainsi que des cookies optionnels de mesure d’audience et de personnalisation. Votre choix est conservé pendant 6 mois et modifiable à tout moment sur{' '}
                <button
                  type="button"
                  onClick={() => navigate('/confidentialite')}
                  className="text-[#1677CE] font-semibold underline underline-offset-2 hover:text-[#0B3568]"
                >
                  Confidentialité &amp; Cookies
                </button>
                .
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCustomize(prev => !prev)}
              className="flex-1 sm:flex-initial px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>Personnaliser</span>
            </button>

            <button
              type="button"
              onClick={handleRefuseAll}
              className="flex-1 sm:flex-initial px-3.5 py-2.5 text-xs font-bold text-[#0B3568] bg-white hover:bg-[#EDF5FD] border border-slate-300 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Tout refuser</span>
            </button>

            <button
              type="button"
              onClick={handleAcceptAll}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] rounded-xl shadow-md shadow-blue-900/20 inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Tout accepter</span>
            </button>
          </div>
        </div>

        {/* Inline Customize Drawer */}
        {showCustomize && (
          <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-slate-100 bg-slate-50/80 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[#0A2A5E] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1677CE]" />
                    <span>Essentiels</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Panier, session et sécurité</div>
                </div>
                <span className="text-[11px] font-bold text-[#1677CE] shrink-0">Actif</span>
              </div>

              <label className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 cursor-pointer">
                <div>
                  <div className="font-bold text-[#0A2A5E]">Mesure d’audience</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Statistiques anonymisées</div>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="w-4 h-4 accent-[#1565C0] rounded cursor-pointer shrink-0"
                />
              </label>

              <label className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 cursor-pointer">
                <div>
                  <div className="font-bold text-[#0A2A5E]">Personnalisation</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Recommandations de soins</div>
                </div>
                <input
                  type="checkbox"
                  checked={personalization}
                  onChange={(e) => setPersonalization(e.target.checked)}
                  className="w-4 h-4 accent-[#1565C0] rounded cursor-pointer shrink-0"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveCustom}
                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0B3568] via-[#1565C0] to-[#1E88E5] hover:from-[#082850] hover:via-[#0F52A3] hover:to-[#1677CE] rounded-xl shadow-sm transition-all"
              >
                Enregistrer mes choix
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
