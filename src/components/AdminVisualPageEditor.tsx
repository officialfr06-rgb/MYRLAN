import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Edit3,
  Globe,
  Layout,
  Save,
  Eye,
  MoveUp,
  MoveDown,
  RotateCcw,
  FileText,
  Sparkles
} from 'lucide-react';
import { authFetch } from '../utils/authToken';

export interface CustomPageSection {
  id: string;
  type: 'hero' | 'text' | 'features' | 'cta';
  heading: string;
  subheading: string;
  content: string;
  buttonText?: string;
  buttonLink?: string;
}

export interface CustomCustomPage {
  id: string;
  slug: string;
  title: string;
  metaDescription: string;
  sections: CustomPageSection[];
  isSystemPage?: boolean;
  published: boolean;
  createdAt: string;
}

interface AdminVisualPageEditorProps {
  customPages: CustomCustomPage[];
  onPagesChange: (pages: CustomCustomPage[]) => void;
  onPreviewPage?: (slug: string) => void;
  showToast: (msg: string) => void;
}

export const AdminVisualPageEditor: React.FC<AdminVisualPageEditorProps> = ({
  customPages,
  onPagesChange,
  onPreviewPage,
  showToast
}) => {
  const [pagesList, setPagesList] = useState<CustomCustomPage[]>(customPages);
  const [filterType, setFilterType] = useState<'all' | 'system' | 'custom'>('all');
  const [editingPage, setEditingPage] = useState<CustomCustomPage | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetSlug, setConfirmResetSlug] = useState<string | null>(null);

  useEffect(() => {
    setPagesList(customPages);
  }, [customPages]);

  useEffect(() => {
    authFetch('/api/admin/custom-pages')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setPagesList(data);
          onPagesChange(data);
        }
      })
      .catch(() => {});
  }, []);

  const systemCount = useMemo(() => pagesList.filter(p => p.isSystemPage).length, [pagesList]);
  const customCount = useMemo(() => pagesList.filter(p => !p.isSystemPage).length, [pagesList]);

  const filteredPages = useMemo(() => {
    if (filterType === 'system') return pagesList.filter(p => p.isSystemPage);
    if (filterType === 'custom') return pagesList.filter(p => !p.isSystemPage);
    return pagesList;
  }, [pagesList, filterType]);

  const handleCreateNew = () => {
    const newPage: CustomCustomPage = {
      id: `pg-${Date.now().toString(36)}`,
      slug: `nouvelle-page-${Math.floor(10 + Math.random() * 89)}`,
      title: 'Nouvelle Page Conseil',
      metaDescription: 'Découvrez notre nouvelle page d’information et conseils parapharmacie.',
      sections: [
        {
          id: `sec-${Date.now()}`,
          type: 'hero',
          heading: 'Titre principal de la page',
          subheading: 'Sous-titre explicatif pour vos visiteurs.',
          content: 'Rédigez ici le texte d’introduction de votre page conseil ou thématique.',
          buttonText: 'Voir le catalogue',
          buttonLink: '/'
        }
      ],
      isSystemPage: false,
      published: true,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setEditingPage(newPage);
  };

  const handleSavePage = async () => {
    if (!editingPage) return;
    const cleanSlug = editingPage.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    if (!cleanSlug || !editingPage.title.trim()) {
      showToast('Le slug URL et le titre de la page sont obligatoires.');
      return;
    }

    const duplicateSlug = pagesList.some(p => p.slug === cleanSlug && p.id !== editingPage.id);
    if (duplicateSlug) {
      showToast(`Une autre page utilise déjà l’URL /${cleanSlug}.`);
      return;
    }

    const pageToSave: CustomCustomPage = {
      ...editingPage,
      slug: cleanSlug,
      title: editingPage.title.trim()
    };

    setSaving(true);
    try {
      const existsIndex = pagesList.findIndex(p => p.id === pageToSave.id);
      const updatedList =
        existsIndex >= 0
          ? pagesList.map(p => (p.id === pageToSave.id ? pageToSave : p))
          : [pageToSave, ...pagesList];

      const res = await authFetch('/api/admin/custom-pages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pages: updatedList })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.pages)) {
        setPagesList(data.pages);
        onPagesChange(data.pages);
        showToast('Page enregistrée et publiée en temps réel.');
        setEditingPage(null);
      } else {
        showToast(data.error || 'Erreur lors de l’enregistrement de la page.');
      }
    } catch {
      showToast('Erreur réseau lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePage = async (id: string) => {
    setSaving(true);
    try {
      const updatedList = pagesList.filter(p => p.id !== id);
      const res = await authFetch('/api/admin/custom-pages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pages: updatedList })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.pages)) {
        setPagesList(data.pages);
        onPagesChange(data.pages);
        setConfirmDeleteId(null);
        showToast('Page personnalisée supprimée.');
      } else {
        showToast(data.error || 'Impossible de supprimer cette page.');
      }
    } catch {
      showToast('Erreur réseau.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetSystemPage = async (slug: string) => {
    setSaving(true);
    try {
      const res = await authFetch(`/api/admin/custom-pages/${encodeURIComponent(slug)}/reset`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.pages)) {
        setPagesList(data.pages);
        onPagesChange(data.pages);
        setConfirmResetSlug(null);
        if (editingPage?.slug === slug) {
          const refreshed = data.pages.find((p: CustomCustomPage) => p.slug === slug);
          if (refreshed) setEditingPage(refreshed);
        }
        showToast('Contenu d’origine restauré avec succès.');
      } else {
        showToast(data.error || 'Erreur lors de la réinitialisation.');
      }
    } catch {
      showToast('Erreur réseau.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPageToMenu = async (page: CustomCustomPage) => {
    try {
      const menuRes = await authFetch('/api/admin/menu');
      const menuData = await menuRes.json();
      const currentItems = Array.isArray(menuData?.items) ? menuData.items : [];
      const targetPath = `/${page.slug}`;
      if (currentItems.some((it: any) => it.path === targetPath)) {
        showToast(`La page « ${page.title} » est déjà présente dans le menu principal.`);
        return;
      }
      const nextItems = [
        ...currentItems,
        {
          id: `m-${Date.now().toString(36)}`,
          label: page.title.slice(0, 32),
          path: targetPath,
          active: true,
          isCustom: true,
          children: []
        }
      ];
      const saveRes = await authFetch('/api/admin/menu', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: nextItems })
      });
      const saveData = await saveRes.json();
      if (saveData.success) {
        showToast(`« ${page.title} » ajoutée au menu de navigation !`);
      } else {
        showToast(saveData.error || 'Impossible d’ajouter au menu.');
      }
    } catch {
      showToast('Erreur réseau lors de l’ajout au menu.');
    }
  };

  const handleAddSection = (type: CustomPageSection['type']) => {
    if (!editingPage) return;
    const newSec: CustomPageSection = {
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      heading:
        type === 'hero'
          ? 'Grand Titre Bannière'
          : type === 'text'
            ? 'Section Texte'
            : type === 'features'
              ? 'Nos Avantages'
              : 'Prêt à commander ?',
      subheading: 'Sous-titre de la section',
      content: 'Contenu détaillé de la section...',
      ...(type === 'cta' || type === 'hero' ? { buttonText: 'Voir le catalogue', buttonLink: '/' } : {})
    };
    setEditingPage({
      ...editingPage,
      sections: [...editingPage.sections, newSec]
    });
  };

  const updateSectionField = (idx: number, patch: Partial<CustomPageSection>) => {
    if (!editingPage) return;
    setEditingPage({
      ...editingPage,
      sections: editingPage.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    });
  };

  const moveSection = (idx: number, direction: 'up' | 'down') => {
    if (!editingPage) return;
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= editingPage.sections.length) return;
    const updated = [...editingPage.sections];
    const tmp = updated[idx];
    updated[idx] = updated[target];
    updated[target] = tmp;
    setEditingPage({ ...editingPage, sections: updated });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layout className="w-5 h-5 text-blue-700" />
            <span>Éditeur Visuel de Pages (Existantes &amp; Nouvelles)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Modifiez directement les pages existantes du site (À propos, Contact, CGV, Livraison, Confidentialité, Marques, Promotions…) ou créez de nouvelles pages sur mesure.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateNew}
          className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Créer une nouvelle page</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterType('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
            filterType === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Toutes les pages ({pagesList.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterType('system')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
            filterType === 'system'
              ? 'bg-blue-700 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Pages existantes du site ({systemCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterType('custom')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
            filterType === 'custom'
              ? 'bg-emerald-700 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Pages personnalisées ({customCount})
        </button>
      </div>

      {/* Existing & Custom Pages List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-xs text-slate-700 bg-slate-50 flex items-center justify-between">
          <span>Pages disponibles à l’édition ({filteredPages.length})</span>
          {saving && <span className="text-blue-600 animate-pulse">Synchronisation...</span>}
        </div>
        {filteredPages.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-2">
            <Globe className="w-8 h-8 text-slate-300 mx-auto" />
            <p>Aucune page dans cette catégorie.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredPages.map(page => (
              <div
                key={page.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm truncate">{page.title}</span>
                    {page.isSystemPage ? (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                        Page du site
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                        Page créée
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        page.published ? 'bg-slate-100 text-slate-700' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {page.published ? 'Publiée' : 'Brouillon'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-blue-700">/{page.slug}</span>
                    <span>• {page.sections.length} section(s)</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onPreviewPage && (
                    <button
                      type="button"
                      onClick={() => onPreviewPage(page.slug)}
                      className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                      title="Ouvrir cette page sur la boutique"
                    >
                      <Eye className="w-3.5 h-3.5" /> Voir
                    </button>
                  )}

                  {!page.isSystemPage && (
                    <button
                      type="button"
                      onClick={() => handleAddPageToMenu(page)}
                      className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                      title="Ajouter ce lien au menu principal"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" /> + Menu
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setEditingPage(JSON.parse(JSON.stringify(page)))}
                    className="px-3 py-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Modifier
                  </button>

                  {page.isSystemPage ? (
                    confirmResetSlug === page.slug ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleResetSystemPage(page.slug)}
                          className="px-2.5 py-1.5 bg-amber-600 text-white rounded-lg text-[11px] font-bold"
                        >
                          Confirmer reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetSlug(null)}
                          className="px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-[11px]"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetSlug(page.slug)}
                        className="p-2 border border-slate-200 hover:bg-amber-50 text-slate-600 hover:text-amber-700 rounded-lg text-xs"
                        title="Restaurer le texte par défaut"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )
                  ) : confirmDeleteId === page.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeletePage(page.id)}
                        className="px-2.5 py-1.5 bg-rose-600 text-white rounded-lg text-[11px] font-bold"
                      >
                        Supprimer
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-[11px]"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(page.id)}
                      className="p-2 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg text-xs"
                      title="Supprimer cette page"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Visual Editor Modal */}
      {editingPage && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white sticky top-0 z-20">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-5 h-5 text-blue-400 shrink-0" />
                <h3 className="font-bold text-sm truncate">
                  {editingPage.isSystemPage
                    ? `Modifier la page du site : /${editingPage.slug}`
                    : 'Éditeur Visuel de Page'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Meta Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Titre principal (et titre SEO)
                  </label>
                  <input
                    type="text"
                    value={editingPage.title}
                    onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    placeholder="Ex: À propos de la Parapharmacie Myrlan"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Slug URL {editingPage.isSystemPage && '(verrouillé pour page existante)'}
                  </label>
                  <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                    <span className="px-2.5 py-2 bg-slate-100 text-slate-500 text-xs font-mono border-r border-slate-200">
                      /
                    </span>
                    <input
                      type="text"
                      disabled={Boolean(editingPage.isSystemPage)}
                      value={editingPage.slug}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          slug: e.target.value.replace(/[^a-z0-9-]/gi, '-').toLowerCase()
                        })
                      }
                      className="w-full px-3 py-2 text-xs font-mono disabled:bg-slate-100 disabled:text-slate-500"
                      placeholder="mon-guide-sante"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Méta Description SEO
                  </label>
                  <input
                    type="text"
                    value={editingPage.metaDescription}
                    onChange={(e) => setEditingPage({ ...editingPage, metaDescription: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    placeholder="Résumé pour Google (160 caractères max)..."
                  />
                </div>
              </div>

              {/* Sections Builder */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                    Sections de la page ({editingPage.sections.length})
                  </h4>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleAddSection('hero')}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Hero Bannière
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddSection('text')}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Bloc Texte
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddSection('features')}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Carte Avantage
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddSection('cta')}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Bouton CTA
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {editingPage.sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="p-4 border border-slate-200 rounded-xl bg-white shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px] uppercase">
                            Section {idx + 1} · {sec.type}
                          </span>
                          <select
                            value={sec.type}
                            onChange={(e) =>
                              updateSectionField(idx, {
                                type: e.target.value as CustomPageSection['type']
                              })
                            }
                            className="px-2 py-0.5 border border-slate-200 rounded text-[11px] bg-slate-50"
                          >
                            <option value="hero">Hero Bannière</option>
                            <option value="text">Bloc Texte</option>
                            <option value="features">Carte Avantage</option>
                            <option value="cta">Bandeau CTA</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                            title="Monter"
                          >
                            <MoveUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 'down')}
                            disabled={idx === editingPage.sections.length - 1}
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                            title="Descendre"
                          >
                            <MoveDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = editingPage.sections.filter(s => s.id !== sec.id);
                              setEditingPage({ ...editingPage, sections: updated });
                            }}
                            className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                            title="Supprimer cette section"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Titre de la section
                          </label>
                          <input
                            type="text"
                            value={sec.heading}
                            onChange={(e) => updateSectionField(idx, { heading: e.target.value })}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Sous-titre / Badge
                          </label>
                          <input
                            type="text"
                            value={sec.subheading}
                            onChange={(e) => updateSectionField(idx, { subheading: e.target.value })}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Contenu / Description
                        </label>
                        <textarea
                          rows={3}
                          value={sec.content}
                          onChange={(e) => updateSectionField(idx, { content: e.target.value })}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                        />
                      </div>

                      {(sec.type === 'cta' || sec.type === 'hero') && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Texte du bouton (optionnel)
                            </label>
                            <input
                              type="text"
                              value={sec.buttonText || ''}
                              onChange={(e) =>
                                updateSectionField(idx, { buttonText: e.target.value })
                              }
                              placeholder="Ex: Faire mon diagnostic"
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Lien du bouton (ex: / ou /contact)
                            </label>
                            <input
                              type="text"
                              value={sec.buttonLink || ''}
                              onChange={(e) =>
                                updateSectionField(idx, { buttonLink: e.target.value })
                              }
                              placeholder="/diagnostic"
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 sticky bottom-0 z-20">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPage.published}
                  onChange={(e) => setEditingPage({ ...editingPage, published: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span>Publier immédiatement sur le site</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSavePage}
                  className="px-5 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Enregistrement...' : 'Enregistrer et publier'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
