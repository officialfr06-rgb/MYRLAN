import React, { useEffect, useState } from 'react';
import {
  ArrowLeft, Camera, CheckCircle, Clock, MapPin, Package,
  Send, ShieldCheck, Store, Trash2, Upload, UserPlus, LogIn
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useShop } from '../context/ShopContext';
import { ClickCollectExpressRequest } from '../types';
import { authFetch } from '../utils/authToken';

const PICKUP_PREFERENCES = [
  'Dès que possible (sous 2h ouvrées)',
  'Aujourd’hui après-midi (14h30 - 19h00)',
  'Demain matin (09h00 - 12h30)',
  'Demain après-midi (14h30 - 19h00)'
];

async function compressImageToJpeg(file: File): Promise<File> {
  if (file.size <= 900 * 1024 && file.type === 'image/jpeg') {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

const ExpressPhotoPreview: React.FC<{ requestId: string }> = ({ requestId }) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let blobUrl = '';
    authFetch(`/api/click-collect-express/${encodeURIComponent(requestId)}/photo`)
      .then(res => (res.ok ? res.blob() : null))
      .then(blob => {
        if (!active || !blob) return;
        blobUrl = URL.createObjectURL(blob);
        setSrc(blobUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [requestId]);

  if (!src) return null;

  return (
    <img
      src={src}
      alt="Photo transmise pour préparation en boutique"
      className="w-20 h-20 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
    />
  );
};

export const ClickCollectExpressPage: React.FC = () => {
  const { currentUser, userProfile, openAccountModal, navigate, showToast } = useShop();

  const [productListText, setProductListText] = useState('');
  const [phone, setPhone] = useState(userProfile.phone || '');
  const [pickupPreference, setPickupPreference] = useState(PICKUP_PREFERENCES[0]);
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requests, setRequests] = useState<ClickCollectExpressRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  useEffect(() => {
    if (userProfile.phone && !phone) {
      setPhone(userProfile.phone);
    }
  }, [userProfile.phone]);

  useEffect(() => {
    if (!currentUser) {
      setRequests([]);
      return;
    }
    setLoadingRequests(true);
    authFetch('/api/click-collect-express/mine')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setRequests(data);
      })
      .catch(() => {})
      .finally(() => setLoadingRequests(false));

    const socket = io();
    socket.on('express-requests-updated', (all: ClickCollectExpressRequest[]) => {
      if (!Array.isArray(all)) return;
      setRequests(all.filter(r => r.userId === currentUser.id));
    });
    return () => {
      socket.disconnect();
    };
  }, [currentUser]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  const handleSelectPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Veuillez sélectionner une image (JPG, PNG ou WEBP).');
      return;
    }
    const compressed = await compressImageToJpeg(file);
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(compressed);
    setPhotoPreviewUrl(URL.createObjectURL(compressed));
  };

  const handleClearPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      openAccountModal({ mode: 'register' });
      showToast('Veuillez créer votre espace client avant d’envoyer une demande Click & Collect Express.');
      return;
    }
    if (!photoFile && productListText.trim().length < 3) {
      showToast('Ajoutez une photo ou décrivez les produits souhaités.');
      return;
    }
    if (phone.trim().length < 6) {
      showToast('Veuillez renseigner votre numéro de téléphone pour être prévenu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('productListText', productListText.trim());
      formData.append('phone', phone.trim());
      formData.append('pickupPreference', pickupPreference);
      formData.append('notes', notes.trim());
      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const res = await authFetch('/api/click-collect-express', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.success && data.request) {
        setRequests(prev => [data.request, ...prev.filter(r => r.id !== data.request.id)]);
        setProductListText('');
        setNotes('');
        handleClearPhoto();
        showToast(`Demande ${data.request.pickupCode} transmise à la boutique de Draguignan !`);
      } else {
        showToast(data.error || 'Impossible d’envoyer votre demande.');
      }
    } catch {
      showToast('Erreur de connexion au serveur.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusBadgeStyle = (status: ClickCollectExpressRequest['status']) => {
    if (status === 'Prête en boutique' || status === 'Récupérée') {
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
    if (status === 'Annulée') {
      return 'bg-rose-50 text-rose-800 border-rose-200';
    }
    if (status === 'En préparation') {
      return 'bg-blue-50 text-blue-800 border-blue-200';
    }
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Boutique Myrlan Draguignan</span>
            <span aria-hidden="true">·</span>
            <span>6 boulevard Général Leclerc, 83300</span>
            <span aria-hidden="true">·</span>
            <span>Préparation sans attente</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Click &amp; Collect Express sur Photo ou Liste
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Prenez en photo votre ancien flacon vide ou écrivez votre liste de soins de parapharmacie. Notre équipe prépare votre sac à l’avance et vous prévient dès qu’il est prêt au comptoir.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 self-start lg:self-center"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour au catalogue</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Request Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          {!currentUser ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <UserPlus className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-lg font-bold text-slate-900">Espace client requis</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Créez votre espace client ou connectez-vous pour transmettre votre photo ou liste et recevoir votre code de retrait Express.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => openAccountModal({ mode: 'register' })}
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" /> Créer mon espace client
                </button>
                <button
                  type="button"
                  onClick={() => openAccountModal({ mode: 'login' })}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl inline-flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" /> Se connecter
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">Nouvelle demande de préparation</h2>
                <span className="text-xs text-slate-500">{currentUser.name}</span>
              </div>

              {/* Photo Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  1. Photo de votre flacon, boîte ou liste (facultatif si liste saisie)
                </label>

                {photoPreviewUrl ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={photoPreviewUrl}
                        alt="Aperçu photo Click & Collect"
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">{photoFile?.name || 'Photo sélectionnée'}</div>
                        <div className="text-[11px] text-emerald-700">Prête pour envoi sécurisé en boutique</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      className="p-2 text-slate-500 hover:text-rose-600 rounded-lg"
                      title="Supprimer la photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/70 hover:bg-blue-50/40 rounded-xl cursor-pointer transition-colors text-center">
                    <div className="flex items-center gap-2 text-blue-700 font-semibold text-xs">
                      <Camera className="w-4 h-4" />
                      <Upload className="w-4 h-4" />
                      <span>Prendre une photo ou importer une image</span>
                    </div>
                    <span className="text-[11px] text-slate-500">Formats acceptés : JPG, PNG, WEBP (transmise uniquement à l’équipe Myrlan)</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleSelectPhoto}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Free Text List */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  2. Liste de vos produits &amp; quantités
                </label>
                <textarea
                  rows={4}
                  value={productListText}
                  onChange={(e) => setProductListText(e.target.value)}
                  placeholder="Ex : 1x La Roche-Posay Cicaplast Baume B5 100ml, 2x Sérum physiologique unidose, 1x Magnésium marin..."
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Téléphone (alerte prêt à retirer) *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="06 12 34 56 78"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Souhait de retrait à Draguignan</label>
                  <select
                    value={pickupPreference}
                    onChange={(e) => setPickupPreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {PICKUP_PREFERENCES.map(pref => (
                      <option key={pref} value={pref}>{pref}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Précisions pour notre équipe (facultatif)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex : Version sans parfum souhaitée, ou grand format économique..."
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Service réservé aux produits de parapharmacie et d’hygiène disponibles à la boutique de Draguignan. Règlement sur place lors du retrait.
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Envoi en cours...' : 'Envoyer ma demande Express'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Right: My Express Requests & Boutique Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
            <div className="font-bold text-slate-900 flex items-center gap-2">
              <Store className="w-4 h-4 text-blue-700" />
              <span>Point de retrait Click &amp; Collect Draguignan</span>
            </div>
            <div className="text-slate-600 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>6 boulevard Général Leclerc, 83300 Draguignan · Accès rapide comptoir réservé</span>
            </div>
            <div className="text-slate-600 flex items-start gap-2">
              <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>Préparation sous 2h ouvrées pendant les horaires d’ouverture</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-700" />
                <span>Mes demandes Express</span>
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">{requests.length}</span>
            </div>

            {!currentUser ? (
              <p className="text-xs text-slate-500">Connectez-vous pour suivre vos demandes de préparation en boutique.</p>
            ) : loadingRequests ? (
              <p className="text-xs text-slate-500">Chargement de vos demandes...</p>
            ) : requests.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Aucune demande Click &amp; Collect Express envoyée pour le moment.
              </p>
            ) : (
              <div className="space-y-3">
                {requests.map(reqItem => (
                  <div key={reqItem.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-slate-900">{reqItem.pickupCode}</span>
                        <span className="text-slate-400 mx-1.5" aria-hidden="true">·</span>
                        <span className="text-[11px] text-slate-500 tabular-nums">{reqItem.createdAt}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${statusBadgeStyle(reqItem.status)}`}>
                        {reqItem.status === 'Prête en boutique' && <CheckCircle className="w-3 h-3" />}
                        <span>{reqItem.status}</span>
                      </span>
                    </div>

                    <div className="flex items-start gap-3">
                      {reqItem.hasPhoto && <ExpressPhotoPreview requestId={reqItem.id} />}
                      <div className="min-w-0 flex-1 space-y-1">
                        {reqItem.productListText && (
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{reqItem.productListText}</p>
                        )}
                        <div className="text-[11px] text-slate-500">Retrait : {reqItem.pickupPreference}</div>
                      </div>
                    </div>

                    {(reqItem.adminNote || reqItem.estimatedTotal !== undefined) && (
                      <div className="p-2.5 bg-white border border-slate-200 rounded-lg space-y-1 text-[11px]">
                        {reqItem.estimatedTotal !== undefined && (
                          <div className="font-bold text-blue-900 tabular-nums">
                            Total estimé en boutique : {reqItem.estimatedTotal.toFixed(2)} €
                          </div>
                        )}
                        {reqItem.adminNote && (
                          <div className="text-slate-700">
                            <strong>Réponse boutique :</strong> {reqItem.adminNote}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
