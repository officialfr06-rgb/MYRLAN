import React, { useState } from 'react';
import {
  X, Plus, Trash2, Edit3, Globe, Sparkles, Layout, Save, CheckCircle2, Eye, EyeOff
} from 'lucide-react';
import { authFetch } from '../utils/authToken';

export interface CustomCustomPage {
  id: string;
  slug: string;
  title: string;
  metaDescription: string;
  sections: {
    id: string;
    type: 'hero' | 'text' | 'features' | 'cta';
    heading: string;
    subheading: string;
    content: string;
    buttonText?: string;
    buttonLink?: string;
  }[];
  published: boolean;
  createdAt: string;
}

interface AdminVisualPageEditorProps {
  customPages: CustomCustomPage[];
  onPagesChange: (pages: CustomCustomPage[]) => void;
  showToast: (msg: string) => void;
}

export const AdminVisualPageEditor: React.FC<AdminVisualPageEditorProps> = ({
  customPages,
  onPagesChange,
  showToast
}) => {
  const [pagesList, setPagesList] = useState<CustomCustomPage[]>(customPages);
  const [editingPage, setEditingPage] = useState<CustomCustomPage | null>(null);
  const [saving, setSaving] = useState(false);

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
      published: true,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setEditingPage(newPage);
  };

  const handleSavePage = async () => {
    if (!editingPage) return;
    if (!editingPage.slug.trim() || !editingPage.title.trim()) {
      showToast('Le slug et le titre de la page sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      const existsIndex = pagesList.findIndex(p => p.id === editingPage.id);
      const updatedList =
        existsIndex >= 0
          ? pagesList.map(p => (p.id === editingPage.id ? editingPage : p))
          : [editingPage, ...pagesList];

      const res = await authFetch('/api/admin/custom-pages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pages: updatedList })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.pages)) {
        setPagesList(data.pages);
        onPagesChange(data.pages);
        showToast('Page enregistrée et publiée avec succès.');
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
    if (!window.confirm('Voulez-vous vraiment supprimer cette page personnalisée ?')) return;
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
        showToast('Page supprimée.');
      }
    } catch {
      showToast('Erreur réseau.');
    }
  };

  const handleAddSection = (type: 'hero' | 'text' | 'features' | 'cta') => {
    if (!editingPage) return;
    const newSec = {
      id: `sec-${Date.now()}`,
      type,
      heading: type === 'hero' ? 'Grand Titre' : type === 'text' ? 'Section Texte' : type === 'features' ? 'Nos Avantages' : 'Prêt à commander ?',
      subheading: 'Sous-titre de la section',
      content: 'Contenu détaillé de la section...',
      buttonText: type === 'cta' ? 'J’en profite' : undefined,
      buttonLink: type === 'cta' ? '/' : undefined
    };
    setEditingPage({
      ...editingPage,
      sections: [...editingPage.sections, newSec]
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layout className="w-5 h-5 text-blue-700" />
            <span>Éditeur Visuel de Pages &amp; Rubriques</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Créez et personnalisez de nouvelles pages web (conseils, dossiers santé, landing pages) intégrées au menu et générant automatiquement leur Sitemap et SEO.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateNew}
          className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Créer une nouvelle page</span>
        </button>
      </div>

      {/* Existing Pages List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-xs text-slate-700 bg-slate-50">
          Pages personnalisées publiées ({pagesList.length})
        </div>
        {pagesList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
            <Globe className="w-8 h-8 text-slate-300 mx-auto" />
            <p>Aucune page personnalisée pour le moment.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pagesList.map(page => (
              <div key={page.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 text-sm truncate">{page.title}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-blue-700">/{page.slug}</span>
                    <span>• {page.sections.length} section(s)</span>
                    <span>• {page.published ? 'Publiée' : 'Brouillon'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => window.open(`/${page.slug}`, '_blank')}
                    className="p-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs"
                    title="Voir la page"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPage(page)}
                    className="px-3 py-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePage(page.id)}
                    className="p-2 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg text-xs"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
              <div className="flex items-center gap-2">
                <Layout className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-sm">Éditeur Visuel de Page</h3>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Titre de la page</label>
                  <input
                    type="text"
                    value={editingPage.title}
                    onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Ex: Guide Solaire & Anti-âge"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Slug URL (ex: /mon-guide)</label>
                  <input
                    type="text"
                    value={editingPage.slug}
                    onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value.replace(/[^a-z0-9-]/gi, '-').toLowerCase() })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                    placeholder="mon-guide-sante"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Méta Description SEO</label>
                  <input
                    type="text"
                    value={editingPage.metaDescription}
                    onChange={(e) => setEditingPage({ ...editingPage, metaDescription: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Résumé pour les moteurs de recherche (160 car. max)..."
                  />
                </div>
              </div>

              {/* Sections Builder */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">Sections de la page</h4>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleAddSection('hero')}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Hero Bannière
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddSection('text')}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Bloc Texte
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddSection('features')}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Grille Avantages
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddSection('cta')}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg"
                    >
                      + Bouton CTA
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {editingPage.sections.map((sec, idx) => (
                    <div key={sec.id} className="p-4 border border-slate-200 rounded-xl bg-white shadow-xs space-y-3 relative group">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px] uppercase">
                          Section {idx + 1} ({sec.type})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = editingPage.sections.filter(s => s.id !== sec.id);
                            setEditingPage({ ...editingPage, sections: updated });
                          }}
                          className="text-rose-600 hover:text-rose-800 p-1"
                          title="Supprimer cette section"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Titre de la section</label>
                          <input
                            type="text"
                            value={sec.heading}
                            onChange={(e) => {
                              const updated = [...editingPage.sections];
                              updated[idx].heading = e.target.value;
                              setEditingPage({ ...editingPage, sections: updated });
                            }}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sous-titre / Accroche</label>
                          <input
                            type="text"
                            value={sec.subheading}
                            onChange={(e) => {
                              const updated = [...editingPage.sections];
                              updated[idx].subheading = e.target.value;
                              setEditingPage({ ...editingPage, sections: updated });
                            }}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Contenu / Description</label>
                        <textarea
                          rows={3}
                          value={sec.content}
                          onChange={(e) => {
                            const updated = [...editingPage.sections];
                            updated[idx].content = e.target.value;
                            setEditingPage({ ...editingPage, sections: updated });
                          }}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                        />
                      </div>

                      {sec.type === 'cta' && (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Texte du bouton</label>
                            <input
                              type="text"
                              value={sec.buttonText || ''}
                              onChange={(e) => {
                                const updated = [...editingPage.sections];
                                updated[idx].buttonText = e.target.value;
                                setEditingPage({ ...editingPage, sections: updated });
                              }}
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Lien de redirection (ex: / ou /contact)</label>
                            <input
                              type="text"
                              value={sec.buttonLink || ''}
                              onChange={(e) => {
                                const updated = [...editingPage.sections];
                                updated[idx].buttonLink = e.target.value;
                                setEditingPage({ ...editingPage, sections: updated });
                              }}
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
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
                  <span>{saving ? 'Enregistrement...' : 'Enregistrer la page'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
