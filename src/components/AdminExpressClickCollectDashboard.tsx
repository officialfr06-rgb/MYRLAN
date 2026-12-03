import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Euro,
  Image as ImageIcon,
  Mail,
  PackageCheck,
  Phone,
  Search,
  Sparkles,
  Store,
  XCircle
} from 'lucide-react';
import { ClickCollectExpressRequest, ClickCollectExpressStatus } from '../types';
import { authFetch } from '../utils/authToken';

interface AdminExpressClickCollectDashboardProps {
  requests: ClickCollectExpressRequest[];
  onRequestsChange: React.Dispatch<React.SetStateAction<ClickCollectExpressRequest[]>>;
  showToast: (msg: string) => void;
}

const EXPRESS_STATUSES: ClickCollectExpressStatus[] = [
  'Reçue',
  'En préparation',
  'Prête en boutique',
  'Récupérée',
  'Annulée'
];

const statusConfig = (status: ClickCollectExpressStatus) => {
  switch (status) {
    case 'Reçue':
      return {
        label: 'Reçue',
        className: 'bg-blue-50 text-blue-800 border-blue-200',
        icon: <Clock className="w-3.5 h-3.5 shrink-0" />
      };
    case 'En préparation':
      return {
        label: 'En préparation',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: <Sparkles className="w-3.5 h-3.5 shrink-0" />
      };
    case 'Prête en boutique':
      return {
        label: 'Prête en boutique',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        icon: <Store className="w-3.5 h-3.5 shrink-0" />
      };
    case 'Récupérée':
      return {
        label: 'Récupérée',
        className: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: <PackageCheck className="w-3.5 h-3.5 shrink-0" />
      };
    case 'Annulée':
      return {
        label: 'Annulée',
        className: 'bg-rose-50 text-rose-800 border-rose-200',
        icon: <XCircle className="w-3.5 h-3.5 shrink-0" />
      };
  }
};

const AdminExpressPhotoPreview: React.FC<{ requestId: string; onZoom?: (url: string) => void }> = ({
  requestId,
  onZoom
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setObjectUrl(null);
    setFailed(false);

    authFetch(`/api/click-collect-express/${encodeURIComponent(requestId)}/photo`)
      .then(async res => {
        if (!res.ok) throw new Error('Photo indisponible');
        return res.blob();
      })
      .then(blob => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [requestId]);

  if (failed) {
    return (
      <div className="h-36 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-xs text-slate-500 gap-1.5">
        <ImageIcon className="w-5 h-5 text-slate-400" />
        <span>Photo privée indisponible</span>
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div className="h-36 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-500">
        Chargement de la photo...
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onZoom?.(objectUrl)}
      className="group relative block w-full h-40 rounded-xl border border-slate-200 overflow-hidden bg-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
      title="Agrandir la photo envoyée par le client"
    >
      <img
        src={objectUrl}
        alt="Photo Click & Collect Express"
        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
      />
      <span className="absolute bottom-2 right-2 px-2 py-1 rounded bg-slate-900/80 text-white text-[11px] font-semibold">
        Agrandir
      </span>
    </button>
  );
};

export const AdminExpressClickCollectDashboard: React.FC<AdminExpressClickCollectDashboardProps> = ({
  requests,
  onRequestsChange,
  showToast
}) => {
  const [statusFilter, setStatusFilter] = useState<'Toutes' | ClickCollectExpressStatus>('Toutes');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftTotals, setDraftTotals] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter(req => {
      const matchStatus = statusFilter === 'Toutes' || req.status === statusFilter;
      const matchQuery =
        !q ||
        req.id.toLowerCase().includes(q) ||
        req.pickupCode.toLowerCase().includes(q) ||
        req.customerName.toLowerCase().includes(q) ||
        req.customerEmail.toLowerCase().includes(q) ||
        req.phone.toLowerCase().includes(q) ||
        req.productListText.toLowerCase().includes(q) ||
        (req.notes || '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [requests, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    return {
      total: requests.length,
      active: requests.filter(r => r.status === 'Reçue' || r.status === 'En préparation').length,
      ready: requests.filter(r => r.status === 'Prête en boutique').length
    };
  }, [requests]);

  const handleUpdate = async (
    reqItem: ClickCollectExpressRequest,
    nextStatus?: ClickCollectExpressStatus
  ) => {
    if (savingId) return;
    setSavingId(reqItem.id);
    const adminNote = draftNotes[reqItem.id] !== undefined ? draftNotes[reqItem.id] : (reqItem.adminNote || '');
    const rawTotal =
      draftTotals[reqItem.id] !== undefined
        ? draftTotals[reqItem.id]
        : reqItem.estimatedTotal !== undefined
          ? String(reqItem.estimatedTotal)
          : '';

    const payload: {
      status?: ClickCollectExpressStatus;
      adminNote: string;
      estimatedTotal?: number | string;
    } = {
      adminNote
    };
    if (nextStatus) payload.status = nextStatus;
    if (rawTotal.trim() !== '') {
      const parsed = Number(rawTotal.replace(',', '.'));
      if (!Number.isNaN(parsed) && parsed >= 0) {
        payload.estimatedTotal = parsed;
      }
    }

    try {
      const res = await authFetch(`/api/admin/click-collect-express/${encodeURIComponent(reqItem.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.request) {
        showToast(data.error || 'Impossible de mettre à jour la demande Express.');
        return;
      }
      onRequestsChange(prev => prev.map(item => (item.id === reqItem.id ? data.request : item)));
      showToast(
        nextStatus === 'Prête en boutique'
          ? `Demande ${reqItem.pickupCode} marquée prête en boutique (email client envoyé si SMTP actif).`
          : `Demande ${reqItem.pickupCode} mise à jour.`
      );
    } catch {
      showToast('Erreur réseau lors de la mise à jour.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Header Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">À traiter (Reçues / En préparation)</div>
          <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">{counts.active}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Prêtes au comptoir Draguignan</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{counts.ready}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Total demandes Express</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{counts.total}</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['Toutes', ...EXPRESS_STATUSES] as const).map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Code retrait, client, téléphone, liste..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Requests List */}
      {filteredRequests.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Camera className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">Aucune demande Click &amp; Collect Express</div>
          <p className="text-xs text-slate-500">
            Les demandes envoyées par photo ou liste depuis la boutique apparaîtront ici en temps réel.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredRequests.map(reqItem => {
            const st = statusConfig(reqItem.status);
            const noteVal = draftNotes[reqItem.id] ?? reqItem.adminNote ?? '';
            const totalVal =
              draftTotals[reqItem.id] ??
              (reqItem.estimatedTotal !== undefined ? String(reqItem.estimatedTotal) : '');
            const isSaving = savingId === reqItem.id;

            return (
              <div
                key={reqItem.id}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-slate-900">{reqItem.pickupCode}</span>
                      <span className="text-[11px] font-mono text-slate-400">{reqItem.id}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Reçue le {reqItem.createdAt} • Retrait souhaité : <strong className="text-slate-800">{reqItem.pickupPreference}</strong>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-semibold ${st.className}`}>
                    {st.icon}
                    <span>{st.label}</span>
                  </span>
                </div>

                {/* Customer Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="font-semibold text-slate-900">{reqItem.customerName}</div>
                  <div className="text-slate-600 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="tabular-nums">{reqItem.phone}</span>
                  </div>
                  <div className="text-slate-600 flex items-center gap-1.5 sm:col-span-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{reqItem.customerEmail}</span>
                  </div>
                </div>

                {/* Photo + List */}
                <div className={`grid gap-3 ${reqItem.hasPhoto ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {reqItem.hasPhoto && (
                    <AdminExpressPhotoPreview
                      requestId={reqItem.id}
                      onZoom={(url) => setZoomPhotoUrl(url)}
                    />
                  )}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Liste / précisions client
                      </div>
                      <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                        {reqItem.productListText || 'Aucune liste écrite (voir photo jointe).'}
                      </p>
                      {reqItem.notes && (
                        <p className="text-[11px] text-slate-600 mt-1.5 pt-1.5 border-t border-slate-200 whitespace-pre-line">
                          <strong>Note client :</strong> {reqItem.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Admin Note & Estimated Total */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Note équipe (visible client &amp; email retrait)
                    </label>
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) => setDraftNotes(prev => ({ ...prev, [reqItem.id]: e.target.value }))}
                      placeholder="Ex : Produit dispo, substitut conseillé, prêt au comptoir..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Total estimé (€)
                    </label>
                    <div className="relative">
                      <Euro className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={totalVal}
                        onChange={(e) => setDraftTotals(prev => ({ ...prev, [reqItem.id]: e.target.value }))}
                        placeholder="0.00"
                        className="w-full pl-8 pr-2.5 py-2 border border-slate-200 rounded-lg text-xs tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                {/* Status Actions */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5">
                    {EXPRESS_STATUSES.map(targetStatus => {
                      const active = reqItem.status === targetStatus;
                      return (
                        <button
                          key={targetStatus}
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleUpdate(reqItem, targetStatus)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? targetStatus === 'Annulée'
                                ? 'bg-rose-600 text-white border-rose-600'
                                : targetStatus === 'Prête en boutique'
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {targetStatus}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleUpdate(reqItem)}
                      className="ml-auto px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Enregistrement...' : 'Enregistrer note / prix'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Zoom Photo Modal */}
      {zoomPhotoUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setZoomPhotoUrl(null)}
        >
          <div
            className="max-w-3xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl p-3 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomPhotoUrl}
              alt="Aperçu photo Click & Collect Express"
              className="max-h-[78vh] w-auto mx-auto rounded-xl object-contain"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setZoomPhotoUrl(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
