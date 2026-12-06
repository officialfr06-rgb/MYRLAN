import React, { useState } from 'react';
import { Store, ShieldCheck, Truck, Award, Mail } from 'lucide-react';
import { useShop } from '../context/ShopContext';

export const Footer: React.FC = () => {
  const {
    showToast,
    setIsFaqOpen,
    setIsChatOpen,
    navigate,
    setSelectedCategory
  } = useShop();

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || isSubscribing) return;
    setIsSubscribing(true);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim(), source: 'footer' })
      });
      const data = await res.json();
      if (data.success) {
        setNewsletterEmail('');
        if (data.alreadySubscribed) {
          showToast('Vous êtes déjà inscrit à notre newsletter Myrlan.');
        } else {
          showToast(`Merci ! Inscription confirmée — profitez de -10% avec le code ${data.promoCode || 'BIENVENUE10'}.`);
        }
      } else {
        showToast(data.error || 'Adresse email invalide.');
      }
    } catch {
      showToast('Erreur de connexion au serveur.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const openCategory = (cat: string) => {
    setSelectedCategory(cat);
    navigate('/');
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  return (
    <footer className="bg-gradient-to-br from-[#07264D] via-[#0B3568] to-[#1565C0] text-blue-100 border-t border-blue-600/40 pt-16 pb-12 mt-20 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

        {/* Newsletter box */}
        <div className="bg-white/10 backdrop-blur-xs rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/20 flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8">
          <div className="space-y-2 text-center lg:text-left">
            <h3 className="text-xl sm:text-2xl font-black text-white">Rejoignez la communauté Myrlan</h3>
            <p className="text-sky-100/90 text-sm">Recevez nos conseils d'experts en parapharmacie, ventes privées et -10% sur votre première commande.</p>
          </div>
          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row w-full lg:w-auto gap-2.5 sm:gap-2">
            <div className="relative flex-1 lg:w-80 min-w-0">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sky-200">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Votre adresse email..."
                className="w-full pl-10 pr-4 py-3 bg-[#07264D]/70 border border-white/25 rounded-xl text-sm text-white placeholder-sky-200/70 focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
            </div>
            <button
              type="submit"
              disabled={isSubscribing}
              className="px-6 py-3 bg-gradient-to-r from-[#1677CE] via-[#1E88E5] to-[#38BDF8] hover:from-[#1262AC] hover:via-[#1677CE] hover:to-[#0EA5E9] disabled:opacity-60 text-white font-bold rounded-xl text-sm transition-all shadow-md shrink-0"
            >
              {isSubscribing ? 'Envoi...' : "S'inscrire"}
            </button>
          </form>
        </div>

        {/* Main Footer Links */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-blue-700 ring-1 ring-blue-500/40 shrink-0">
                <img
                  src="/logo-myrlan.jpg"
                  alt="Logo Myrlan Parapharmacie"
                  width={40}
                  height={40}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xl font-black text-white tracking-tight">Myrlan</span>
            </div>
            <p className="text-xs text-blue-300 leading-relaxed">
              Votre parapharmacie en ligne de confiance. Large sélection de produits de dermo-cosmétique, beauté, hygiène, bio et compléments alimentaires au meilleur prix.
            </p>
            <div className="text-xs text-sky-200 font-medium space-y-1">
              <div>6 boulevard Général Leclerc, 83300 Draguignan • Parapharmacie</div>
              <div>
                Tél :{' '}
                <a href="tel:+33950316417" className="text-white font-semibold hover:underline tabular-nums">
                  09 50 31 64 17
                </a>{' '}
                •{' '}
                <a href="mailto:myrlan@myrlan.com" className="text-white font-semibold hover:underline">
                  myrlan@myrlan.com
                </a>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-4">Catalogue &amp; Découverte</h4>
            <ul className="space-y-2.5 text-xs text-blue-300">
              <li><button onClick={() => openCategory('Maquillage correcteur')} className="hover:text-white transition-colors">Maquillage correcteur</button></li>
              <li><button onClick={() => openCategory('Soins du visage')} className="hover:text-white transition-colors">Soins du visage</button></li>
              <li><button onClick={() => openCategory('Protection solaire')} className="hover:text-white transition-colors">Protection solaire</button></li>
              <li><button onClick={() => openCategory('Compléments alimentaires')} className="hover:text-white transition-colors">Compléments alimentaires</button></li>
              <li><button onClick={() => navigate('/marques')} className="hover:text-white transition-colors">Toutes nos Marques</button></li>
              <li><button onClick={() => navigate('/promotions')} className="hover:text-white transition-colors">Promotions &amp; Codes Promo</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-4">Service Client &amp; Conseils</h4>
            <ul className="space-y-2.5 text-xs text-blue-300">
              <li><button onClick={() => navigate('/routine')} className="hover:text-white transition-colors text-left">Créateur de Routine (-5%)</button></li>
              <li><button onClick={() => navigate('/click-collect-express')} className="hover:text-white transition-colors text-left">Click &amp; Collect Express Photo/Liste</button></li>
              <li><button onClick={() => navigate('/diagnostic')} className="hover:text-white transition-colors text-left">Diagnostic Peau &amp; Bien-être</button></li>
              <li><button onClick={() => navigate('/rendez-vous')} className="hover:text-white transition-colors text-left">Prendre RDV Conseil</button></li>
              <li><button onClick={() => navigate('/commandes')} className="hover:text-white transition-colors text-left">Suivi de commande &amp; Factures</button></li>
              <li><button onClick={() => navigate('/livraison-retours')} className="hover:text-white transition-colors text-left">Livraison &amp; Retours</button></li>
              <li><button onClick={() => navigate('/conseils')} className="hover:text-white transition-colors text-left">Conseils Beauté &amp; Dossiers</button></li>
              <li><button onClick={() => setIsFaqOpen(true)} className="hover:text-white transition-colors text-left">Questions fréquentes (FAQ)</button></li>
              <li><button onClick={() => navigate('/contact')} className="hover:text-white transition-colors text-left">Contact &amp; Click &amp; Collect</button></li>
              <li><button onClick={() => setIsChatOpen(true)} className="hover:text-white transition-colors text-left">Chat Conseil en direct</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-4">Sécurité &amp; Engagements</h4>
            <ul className="space-y-3 text-xs text-blue-300">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Paiement 100% sécurisé SSL</span>
              </li>
              <li className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-300 shrink-0" />
                <span>100% Produits officiels garantis</span>
              </li>
              <li className="text-[11px] text-blue-300/90 leading-relaxed pt-1 border-t border-blue-900">
                Anti-phishing : aucun conseiller Myrlan ne demande vos codes bancaires ou mots de passe par SMS ou téléphone.
              </li>
              <li className="pt-1">
                <button onClick={() => navigate('/a-propos')} className="text-amber-300 hover:text-amber-200 font-bold underline">
                  Découvrir notre parapharmacie →
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-8 border-t border-blue-900 flex flex-col sm:flex-row items-center justify-between text-xs text-blue-400 gap-4">
          <div>
            &copy; 2026 Myrlan. Tous droits réservés • Parapharmacie en ligne.
          </div>
          <div className="flex flex-wrap gap-6">
            <button onClick={() => navigate('/cgv')} className="hover:text-white transition-colors">CGV</button>
            <button onClick={() => navigate('/livraison-retours')} className="hover:text-white transition-colors">Livraison &amp; Retours</button>
            <button onClick={() => navigate('/mentions-legales')} className="hover:text-white transition-colors">Mentions Légales</button>
            <button onClick={() => navigate('/confidentialite')} className="hover:text-white transition-colors">Confidentialité &amp; Cookies</button>
            <a href="/.well-known/security.txt" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">security.txt</a>
          </div>
        </div>

      </div>
    </footer>
  );
};
