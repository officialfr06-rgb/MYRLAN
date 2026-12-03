import React, { useState, useEffect } from 'react';
import {
  Menu, Plus, Trash2, Edit3, Save, Globe, MoveUp, MoveDown, CheckCircle2, Layout, Link as LinkIcon
} from 'lucide-react';
import { authFetch } from '../utils/authToken';

export interface MenuItemConfig {
  id: string;
  label: string;
  path: string;
  active: boolean;
  isCustom?: boolean;
}

interface AdminMenuEditorProps {
  showToast: (msg: string) => void;
}

export const DEFAULT_MENU_ITEMS: MenuItemConfig[] = [
  { id: 'm-1', label: 'Catalogue', path: '/', active: true },
  { id: 'm-2', label: 'Routine -10%', path: '/routine', active: true },
  { id: 'm-3', label: 'Express Photo/Liste', path: '/click-collect-express', active: true },
  { id: 'm-4', label: 'Diagnostic', path: '/diagnostic', active: true },
  { id: 'm-5', label: 'Rendez-vous', path: '/rendez-vous', active: true },
  { id: 'm-6', label: 'Marques', path: '/marques', active: true },
  { id: 'm-7', label: 'Promotions', path: '/promotions', active: true },
  { id: 'm-8', label: 'Conseils Beauté & Santé', path: '/conseils', active: true },
  { id: 'm-9', label: 'À propos', path: '/a-propos', active: true },
  { id: 'm-10', label: 'Contact', path: '/contact', active: true }
];

export const AdminMenuEditor: React.FC<AdminMenuEditorProps> = ({ showToast }) => {
  const [items, setItems] = useState<MenuItemConfig[]>(DEFAULT_MENU_ITEMS);
  const [saving, setSaving] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newPath, setNewPath] = useState('');

  useEffect(() => {
    authFetch('/api/admin/menu')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setItems(data.items);
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (updatedItems: MenuItemConfig[]) => {
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/menu', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: updatedItems })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.items)) {
        setItems(data.items);
        showToast('Menu de navigation mis à jour avec succès.');
      } else {
        showToast(data.error || 'Erreur lors de la mise à jour du menu.');
      }
    } catch {
      showToast('Erreur réseau.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newPath.trim()) {
      showToast('Libellé et lien URL obligatoires.');
      return;
    }
    const newItem: MenuItemConfig = {
      id: `m-${Date.now().toString(36)}`,
      label: newLabel.trim(),
      path: newPath.trim().startsWith('/') ? newPath.trim() : `/${newPath.trim()}`,
      active: true,
      isCustom: true
    };
    const updated = [...items, newItem];
    setNewLabel('');
    setNewPath('');
    handleSave(updated);
  };

  const handleToggleActive = (id: string) => {
    const updated = items.map(item => (item.id === id ? { ...item, active: !item.active } : item));
    handleSave(updated);
  };

  const handleDelete = (id: string) => {
    const updated = items.filter(item => item.id !== id);
    handleSave(updated);
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    handleSave(updated);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Menu className="w-5 h-5 text-blue-700" />
          <span>Personnalisation du Menu de Navigation</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Ajoutez, masquez, réorganisez ou supprimez les rubriques affichées dans la barre de navigation principale de la boutique en temps réel.
        </p>
      </div>

      {/* Add New Menu Item Form */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs space-y-4">
        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">Ajouter une nouvelle rubrique au menu</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Libellé affiché</label>
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ex : Nouveautés, Bios, Guide..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Lien URL (ex: /ma-page ou /marques)</label>
            <input
              type="text"
              required
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="/ma-page-speciale"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter au menu</span>
          </button>
        </div>
      </form>

      {/* Menu Items Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-xs text-slate-700 bg-slate-50 flex items-center justify-between">
          <span>Rubriques du menu ({items.length})</span>
          {saving && <span className="text-blue-600 font-medium animate-pulse">Enregistrement...</span>}
        </div>
        <div className="divide-y divide-slate-100">
          {items.map((item, index) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs font-bold text-slate-400 w-6">{index + 1}.</span>
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 text-sm truncate">{item.label}</div>
                  <div className="text-xs font-mono text-blue-700">{item.path}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMove(index, 'up')}
                  disabled={index === 0}
                  className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                  title="Monter"
                >
                  <MoveUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(index, 'down')}
                  disabled={index === items.length - 1}
                  className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                  title="Descendre"
                >
                  <MoveDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleActive(item.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    item.active
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  {item.active ? 'Affiché' : 'Masqué'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-2 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg text-xs"
                  title="Supprimer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
