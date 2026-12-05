import React, { useState, useEffect } from 'react';
import {
  Menu,
  Plus,
  Trash2,
  Edit3,
  Save,
  MoveUp,
  MoveDown,
  FolderTree,
  ChevronDown,
  ChevronRight,
  X,
  RefreshCw,
  Tag
} from 'lucide-react';
import { authFetch } from '../utils/authToken';
import {
  MenuItemConfig,
  MenuSubItemConfig,
  CatalogCategoryConfig,
  CatalogSubcategoryConfig
} from '../types';

interface AdminMenuEditorProps {
  showToast: (msg: string) => void;
}

function buildCategoryPath(category: string, subcategory?: string): string {
  const params = new URLSearchParams();
  if (category) params.set('categorie', category);
  if (subcategory) params.set('sous_categorie', subcategory);
  return `/?${params.toString()}`;
}

export const AdminMenuEditor: React.FC<AdminMenuEditorProps> = ({ showToast }) => {
  const [subTab, setSubTab] = useState<'menu' | 'categories'>('menu');

  // Menu items state
  const [items, setItems] = useState<MenuItemConfig[]>([]);
  const [savingMenu, setSavingMenu] = useState(false);

  // Add top-level menu item form
  const [newLabel, setNewLabel] = useState('');
  const [newPath, setNewPath] = useState('');
  const [newCatFilter, setNewCatFilter] = useState('');
  const [newSubFilter, setNewSubFilter] = useState('');

  // Inline edit top-level menu item
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [editMenuDraft, setEditMenuDraft] = useState<{
    label: string;
    path: string;
    categoryFilter: string;
    subcategoryFilter: string;
  }>({ label: '', path: '', categoryFilter: '', subcategoryFilter: '' });

  // Expanded menu items to view/manage subcategories (children)
  const [expandedMenuIds, setExpandedMenuIds] = useState<Record<string, boolean>>({});
  // Draft for adding a child to a specific menu item
  const [childDrafts, setChildDrafts] = useState<
    Record<string, { label: string; path: string; categoryFilter: string; subcategoryFilter: string }>
  >({});
  // Inline edit child
  const [editingChildKey, setEditingChildKey] = useState<string | null>(null); // `${parentId}:${childId}`
  const [editChildDraft, setEditChildDraft] = useState<{
    label: string;
    path: string;
    categoryFilter: string;
    subcategoryFilter: string;
  }>({ label: '', path: '', categoryFilter: '', subcategoryFilter: '' });

  // Catalog categories & subcategories state
  const [categories, setCategories] = useState<CatalogCategoryConfig[]>([]);
  const [savingCats, setSavingCats] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [newSubNames, setNewSubNames] = useState<Record<string, string>>({});
  const [editingSubKey, setEditingSubKey] = useState<string | null>(null); // `${catId}:${subId}`
  const [editSubName, setEditSubName] = useState('');

  useEffect(() => {
    authFetch('/api/admin/menu')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data?.items)) {
          setItems(data.items);
          if (data.items[0]?.id) {
            setExpandedMenuIds({ [data.items[0].id]: true });
          }
        }
      })
      .catch(() => {});

    authFetch('/api/admin/categories')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data?.categories)) {
          setCategories(data.categories);
        }
      })
      .catch(() => {});
  }, []);

  // ==================================================================
  // MENU SAVE & ACTIONS
  // ==================================================================
  const saveMenu = async (updatedItems: MenuItemConfig[], successMsg = 'Menu de navigation mis à jour.') => {
    setSavingMenu(true);
    try {
      const res = await authFetch('/api/admin/menu', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: updatedItems })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.items)) {
        setItems(data.items);
        showToast(successMsg);
        return true;
      }
      showToast(data.error || 'Erreur lors de la mise à jour du menu.');
      return false;
    } catch {
      showToast('Erreur réseau lors de l’enregistrement du menu.');
      return false;
    } finally {
      setSavingMenu(false);
    }
  };

  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    const rawPath = newPath.trim() || (newCatFilter ? buildCategoryPath(newCatFilter, newSubFilter || undefined) : '');
    if (!label || !rawPath) {
      showToast('Le libellé et le lien URL (ou une catégorie) sont obligatoires.');
      return;
    }
    const newItem: MenuItemConfig = {
      id: `m-${Date.now().toString(36)}`,
      label,
      path: rawPath.startsWith('/') ? rawPath : `/${rawPath}`,
      active: true,
      isCustom: true,
      ...(newCatFilter ? { categoryFilter: newCatFilter } : {}),
      ...(newSubFilter ? { subcategoryFilter: newSubFilter } : {}),
      children: []
    };
    const ok = await saveMenu([...items, newItem], 'Rubrique ajoutée au menu.');
    if (ok) {
      setNewLabel('');
      setNewPath('');
      setNewCatFilter('');
      setNewSubFilter('');
    }
  };

  const startEditMenu = (item: MenuItemConfig) => {
    setEditingMenuId(item.id);
    setEditMenuDraft({
      label: item.label,
      path: item.path,
      categoryFilter: item.categoryFilter || '',
      subcategoryFilter: item.subcategoryFilter || ''
    });
  };

  const handleSaveEditMenu = async (id: string) => {
    const label = editMenuDraft.label.trim();
    const path = editMenuDraft.path.trim();
    if (!label || !path) {
      showToast('Libellé et lien URL obligatoires.');
      return;
    }
    const updated = items.map(it =>
      it.id === id
        ? {
            ...it,
            label,
            path: path.startsWith('/') ? path : `/${path}`,
            categoryFilter: editMenuDraft.categoryFilter.trim() || undefined,
            subcategoryFilter: editMenuDraft.subcategoryFilter.trim() || undefined
          }
        : it
    );
    const ok = await saveMenu(updated, 'Rubrique modifiée.');
    if (ok) setEditingMenuId(null);
  };

  const handleToggleMenuActive = (id: string) => {
    saveMenu(items.map(it => (it.id === id ? { ...it, active: !it.active } : it)));
  };

  const handleDeleteMenu = (id: string) => {
    saveMenu(items.filter(it => it.id !== id), 'Rubrique supprimée du menu.');
  };

  const handleMoveMenu = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    saveMenu(updated);
  };

  // Sub-items (children) inside a menu item
  const getChildDraft = (parentId: string) =>
    childDrafts[parentId] || { label: '', path: '', categoryFilter: '', subcategoryFilter: '' };

  const updateChildDraft = (
    parentId: string,
    patch: Partial<{ label: string; path: string; categoryFilter: string; subcategoryFilter: string }>
  ) => {
    setChildDrafts(prev => ({
      ...prev,
      [parentId]: { ...getChildDraft(parentId), ...patch }
    }));
  };

  const handleAddChild = async (parentId: string) => {
    const draft = getChildDraft(parentId);
    const label = draft.label.trim();
    const path =
      draft.path.trim() ||
      (draft.categoryFilter ? buildCategoryPath(draft.categoryFilter, draft.subcategoryFilter || undefined) : '');
    if (!label || !path) {
      showToast('Libellé et lien URL (ou catégorie) requis pour la sous-rubrique.');
      return;
    }
    const newChild: MenuSubItemConfig = {
      id: `ms-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      path: path.startsWith('/') ? path : `/${path}`,
      active: true,
      ...(draft.categoryFilter ? { categoryFilter: draft.categoryFilter } : {}),
      ...(draft.subcategoryFilter ? { subcategoryFilter: draft.subcategoryFilter } : {})
    };
    const updated = items.map(it =>
      it.id === parentId ? { ...it, children: [...(it.children || []), newChild] } : it
    );
    const ok = await saveMenu(updated, 'Sous-rubrique ajoutée.');
    if (ok) {
      setChildDrafts(prev => ({
        ...prev,
        [parentId]: { label: '', path: '', categoryFilter: '', subcategoryFilter: '' }
      }));
    }
  };

  const startEditChild = (parentId: string, child: MenuSubItemConfig) => {
    setEditingChildKey(`${parentId}:${child.id}`);
    setEditChildDraft({
      label: child.label,
      path: child.path,
      categoryFilter: child.categoryFilter || '',
      subcategoryFilter: child.subcategoryFilter || ''
    });
  };

  const handleSaveEditChild = async (parentId: string, childId: string) => {
    const label = editChildDraft.label.trim();
    const path = editChildDraft.path.trim();
    if (!label || !path) {
      showToast('Libellé et lien URL obligatoires.');
      return;
    }
    const updated = items.map(it =>
      it.id !== parentId
        ? it
        : {
            ...it,
            children: (it.children || []).map(ch =>
              ch.id === childId
                ? {
                    ...ch,
                    label,
                    path: path.startsWith('/') ? path : `/${path}`,
                    categoryFilter: editChildDraft.categoryFilter.trim() || undefined,
                    subcategoryFilter: editChildDraft.subcategoryFilter.trim() || undefined
                  }
                : ch
            )
          }
    );
    const ok = await saveMenu(updated, 'Sous-rubrique modifiée.');
    if (ok) setEditingChildKey(null);
  };

  const handleToggleChildActive = (parentId: string, childId: string) => {
    const updated = items.map(it =>
      it.id !== parentId
        ? it
        : {
            ...it,
            children: (it.children || []).map(ch => (ch.id === childId ? { ...ch, active: !ch.active } : ch))
          }
    );
    saveMenu(updated);
  };

  const handleDeleteChild = (parentId: string, childId: string) => {
    const updated = items.map(it =>
      it.id !== parentId
        ? it
        : { ...it, children: (it.children || []).filter(ch => ch.id !== childId) }
    );
    saveMenu(updated, 'Sous-rubrique supprimée.');
  };

  const handleMoveChild = (parentId: string, index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = items.map(it => {
      if (it.id !== parentId) return it;
      const children = [...(it.children || [])];
      if (targetIndex < 0 || targetIndex >= children.length) return it;
      const tmp = children[index];
      children[index] = children[targetIndex];
      children[targetIndex] = tmp;
      return { ...it, children };
    });
    saveMenu(updated);
  };

  const handleSyncMenuFromCategories = async () => {
    const activeCats = categories.filter(c => c.active);
    if (activeCats.length === 0) {
      showToast('Aucune catégorie active à synchroniser.');
      return;
    }
    const generatedChildren: MenuSubItemConfig[] = [];
    activeCats.forEach((cat, cIdx) => {
      generatedChildren.push({
        id: `ms-sync-${cIdx}`,
        label: cat.name,
        path: buildCategoryPath(cat.name),
        active: true,
        categoryFilter: cat.name
      });
      (cat.subcategories || [])
        .filter(s => s.active)
        .forEach((sub, sIdx) => {
          generatedChildren.push({
            id: `ms-sync-${cIdx}-${sIdx}`,
            label: `↳ ${cat.name} › ${sub.name}`,
            path: buildCategoryPath(cat.name, sub.name),
            active: true,
            categoryFilter: cat.name,
            subcategoryFilter: sub.name
          });
        });
    });

    const catalogueIdx = items.findIndex(it => it.path === '/' || it.id === 'm-1');
    let updated: MenuItemConfig[];
    if (catalogueIdx >= 0) {
      updated = items.map((it, idx) =>
        idx === catalogueIdx ? { ...it, children: generatedChildren } : it
      );
      setExpandedMenuIds(prev => ({ ...prev, [items[catalogueIdx].id]: true }));
    } else {
      const catMenu: MenuItemConfig = {
        id: 'm-1',
        label: 'Catalogue',
        path: '/',
        active: true,
        children: generatedChildren
      };
      updated = [catMenu, ...items];
      setExpandedMenuIds(prev => ({ ...prev, 'm-1': true }));
    }
    await saveMenu(updated, 'Sous-catégories du menu synchronisées depuis le catalogue.');
  };

  // ==================================================================
  // CATALOG CATEGORIES & SUBCATEGORIES SAVE & ACTIONS
  // ==================================================================
  const saveCategories = async (
    updatedCats: CatalogCategoryConfig[],
    successMsg = 'Catégories et sous-catégories enregistrées.'
  ) => {
    setSavingCats(true);
    try {
      const res = await authFetch('/api/admin/categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: updatedCats })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.categories)) {
        setCategories(data.categories);
        if (Array.isArray(data.menuItems)) {
          setItems(data.menuItems);
        }
        showToast(successMsg);
        return true;
      }
      showToast(data.error || 'Erreur lors de l’enregistrement des catégories.');
      return false;
    } catch {
      showToast('Erreur réseau lors de l’enregistrement des catégories.');
      return false;
    } finally {
      setSavingCats(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCatName.trim();
    if (!name) {
      showToast('Veuillez saisir un nom de catégorie.');
      return;
    }
    if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      showToast('Cette catégorie existe déjà.');
      return;
    }
    const newCat: CatalogCategoryConfig = {
      id: `cat-${Date.now().toString(36)}`,
      name,
      active: true,
      subcategories: []
    };
    const ok = await saveCategories([...categories, newCat], `Catégorie « ${name} » ajoutée.`);
    if (ok) setNewCatName('');
  };

  const handleSaveEditCategory = async (catId: string) => {
    const clean = editCatName.trim();
    if (!clean) {
      showToast('Le nom de la catégorie est obligatoire.');
      return;
    }
    const updated = categories.map(c => (c.id === catId ? { ...c, name: clean } : c));
    const ok = await saveCategories(updated, 'Catégorie renommée.');
    if (ok) setEditingCatId(null);
  };

  const handleToggleCategory = (catId: string) => {
    saveCategories(categories.map(c => (c.id === catId ? { ...c, active: !c.active } : c)));
  };

  const handleDeleteCategory = (catId: string) => {
    saveCategories(categories.filter(c => c.id !== catId), 'Catégorie supprimée.');
  };

  const handleMoveCategory = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const updated = [...categories];
    const tmp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = tmp;
    saveCategories(updated);
  };

  const handleAddSubcategory = async (catId: string) => {
    const name = (newSubNames[catId] || '').trim();
    if (!name) {
      showToast('Veuillez saisir le nom de la sous-catégorie.');
      return;
    }
    const targetCat = categories.find(c => c.id === catId);
    if (targetCat?.subcategories.some(s => s.name.toLowerCase() === name.toLowerCase())) {
      showToast('Cette sous-catégorie existe déjà dans cette catégorie.');
      return;
    }
    const newSub: CatalogSubcategoryConfig = {
      id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      active: true
    };
    const updated = categories.map(c =>
      c.id === catId ? { ...c, subcategories: [...(c.subcategories || []), newSub] } : c
    );
    const ok = await saveCategories(updated, `Sous-catégorie « ${name} » ajoutée.`);
    if (ok) setNewSubNames(prev => ({ ...prev, [catId]: '' }));
  };

  const handleSaveEditSubcategory = async (catId: string, subId: string) => {
    const clean = editSubName.trim();
    if (!clean) {
      showToast('Le nom de la sous-catégorie est obligatoire.');
      return;
    }
    const updated = categories.map(c =>
      c.id !== catId
        ? c
        : {
            ...c,
            subcategories: c.subcategories.map(s => (s.id === subId ? { ...s, name: clean } : s))
          }
    );
    const ok = await saveCategories(updated, 'Sous-catégorie modifiée.');
    if (ok) setEditingSubKey(null);
  };

  const handleToggleSubcategory = (catId: string, subId: string) => {
    const updated = categories.map(c =>
      c.id !== catId
        ? c
        : {
            ...c,
            subcategories: c.subcategories.map(s => (s.id === subId ? { ...s, active: !s.active } : s))
          }
    );
    saveCategories(updated);
  };

  const handleDeleteSubcategory = (catId: string, subId: string) => {
    const updated = categories.map(c =>
      c.id !== catId
        ? c
        : { ...c, subcategories: c.subcategories.filter(s => s.id !== subId) }
    );
    saveCategories(updated, 'Sous-catégorie supprimée.');
  };

  const handleMoveSubcategory = (catId: string, index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = categories.map(c => {
      if (c.id !== catId) return c;
      const subs = [...c.subcategories];
      if (targetIndex < 0 || targetIndex >= subs.length) return c;
      const tmp = subs[index];
      subs[index] = subs[targetIndex];
      subs[targetIndex] = tmp;
      return { ...c, subcategories: subs };
    });
    saveCategories(updated);
  };

  const selectedNewCatObj = categories.find(c => c.name === newCatFilter);

  return (
    <div className="space-y-6">
      {/* Header & Sub-tab Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Menu className="w-5 h-5 text-blue-700" />
            <span>Menu de Navigation, Catégories &amp; Sous-catégories</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Ajoutez, modifiez, réorganisez ou masquez en temps réel les rubriques du menu principal ainsi que les catégories et sous-catégories de vos produits.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('menu')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              subTab === 'menu' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Menu className="w-3.5 h-3.5" />
            <span>Menu &amp; Sous-menus ({items.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              subTab === 'categories' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>Catégories Catalogue ({categories.length})</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* SUB-TAB 1: NAVIGATION MENU & DROPDOWN SUBCATEGORIES          */}
      {/* ============================================================ */}
      {subTab === 'menu' && (
        <div className="space-y-6">
          {/* Add Top-Level Menu Item */}
          <form onSubmit={handleAddMenuItem} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                Ajouter une rubrique ou catégorie au menu principal
              </h3>
              <button
                type="button"
                onClick={handleSyncMenuFromCategories}
                disabled={savingMenu}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Importer catégories &amp; sous-catégories sous « Catalogue »</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Libellé affiché <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Ex : Soins du visage, Maquillage correcteur..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Lier à une catégorie (optionnel)
                </label>
                <select
                  value={newCatFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewCatFilter(val);
                    setNewSubFilter('');
                    if (val) {
                      setNewPath(buildCategoryPath(val));
                      if (!newLabel.trim()) setNewLabel(val);
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="">— Page personnalisée / lien libre —</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Sous-catégorie (optionnel)
                </label>
                <select
                  value={newSubFilter}
                  disabled={!newCatFilter || !selectedNewCatObj?.subcategories?.length}
                  onChange={(e) => {
                    const subVal = e.target.value;
                    setNewSubFilter(subVal);
                    if (newCatFilter) {
                      setNewPath(buildCategoryPath(newCatFilter, subVal || undefined));
                      if (subVal && (!newLabel.trim() || newLabel === newCatFilter)) {
                        setNewLabel(subVal);
                      }
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">Toute la catégorie</option>
                  {(selectedNewCatObj?.subcategories || []).map(s => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Lien URL <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newPath}
                  onChange={(e) => setNewPath(e.target.value)}
                  placeholder="/ma-page ou /?categorie=..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingMenu}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter au menu</span>
              </button>
            </div>
          </form>

          {/* Menu Items & Nested Submenus */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 font-semibold text-xs text-slate-700 bg-slate-50 flex items-center justify-between">
              <span>Rubriques du menu principal ({items.length})</span>
              {savingMenu && <span className="text-blue-600 font-medium animate-pulse">Enregistrement...</span>}
            </div>
            <div className="divide-y divide-slate-200">
              {items.map((item, index) => {
                const children = item.children || [];
                const isExpanded = Boolean(expandedMenuIds[item.id]);
                const isEditing = editingMenuId === item.id;
                const childDraft = getChildDraft(item.id);
                const draftCatObj = categories.find(c => c.name === childDraft.categoryFilter);

                return (
                  <div key={item.id} className="p-4 space-y-3 hover:bg-slate-50/50">
                    {/* Top-level row */}
                    {isEditing ? (
                      <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-1">Libellé</label>
                            <input
                              type="text"
                              value={editMenuDraft.label}
                              onChange={(e) => setEditMenuDraft(prev => ({ ...prev, label: e.target.value }))}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-1">Lien URL</label>
                            <input
                              type="text"
                              value={editMenuDraft.path}
                              onChange={(e) => setEditMenuDraft(prev => ({ ...prev, path: e.target.value }))}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-1">Filtre Catégorie</label>
                            <select
                              value={editMenuDraft.categoryFilter}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditMenuDraft(prev => ({
                                  ...prev,
                                  categoryFilter: val,
                                  subcategoryFilter: '',
                                  path: val ? buildCategoryPath(val) : prev.path
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                            >
                              <option value="">Aucun</option>
                              {categories.map(c => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-1">Filtre Sous-catégorie</label>
                            <select
                              value={editMenuDraft.subcategoryFilter}
                              disabled={!editMenuDraft.categoryFilter}
                              onChange={(e) => {
                                const subVal = e.target.value;
                                setEditMenuDraft(prev => ({
                                  ...prev,
                                  subcategoryFilter: subVal,
                                  path: prev.categoryFilter
                                    ? buildCategoryPath(prev.categoryFilter, subVal || undefined)
                                    : prev.path
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                            >
                              <option value="">Toutes</option>
                              {(categories.find(c => c.name === editMenuDraft.categoryFilter)?.subcategories || []).map(s => (
                                <option key={s.id} value={s.name}>{s.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMenuId(null)}
                            className="px-3 py-1.5 border border-slate-300 bg-white text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Annuler
                          </button>
                          <button
                            type="button"
                            disabled={savingMenu}
                            onClick={() => handleSaveEditMenu(item.id)}
                            className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" /> Enregistrer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMenuIds(prev => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 shrink-0"
                            title="Gérer les sous-catégories / sous-rubriques"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                          <span className="font-mono text-xs font-bold text-slate-400 w-5 shrink-0">
                            {index + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-slate-900 text-sm truncate">{item.label}</span>
                              {children.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                                  {children.length} sous-rubrique{children.length > 1 ? 's' : ''}
                                </span>
                              )}
                              {item.categoryFilter && (
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                                  Cat : {item.categoryFilter}
                                  {item.subcategoryFilter ? ` › ${item.subcategoryFilter}` : ''}
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-mono text-blue-700 truncate">{item.path}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMenuIds(prev => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="px-2.5 py-1.5 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <FolderTree className="w-3.5 h-3.5 text-blue-700" />
                            <span>Sous-menus ({children.length})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveMenu(index, 'up')}
                            disabled={index === 0}
                            className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                            title="Monter"
                          >
                            <MoveUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveMenu(index, 'down')}
                            disabled={index === items.length - 1}
                            className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                            title="Descendre"
                          >
                            <MoveDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditMenu(item)}
                            className="px-2.5 py-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                            title="Modifier"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleMenuActive(item.id)}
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
                            onClick={() => handleDeleteMenu(item.id)}
                            className="p-1.5 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg text-xs"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Expanded Sub-menu / Subcategories Section */}
                    {isExpanded && (
                      <div className="ml-4 sm:ml-10 pl-4 border-l-2 border-blue-200 space-y-3 pt-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Sous-catégories &amp; sous-liens affichés au survol de « {item.label} »
                        </div>

                        {children.length > 0 && (
                          <div className="space-y-2">
                            {children.map((child, cIdx) => {
                              const childKey = `${item.id}:${child.id}`;
                              const isChildEditing = editingChildKey === childKey;

                              if (isChildEditing) {
                                return (
                                  <div key={child.id} className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2.5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                      <input
                                        type="text"
                                        value={editChildDraft.label}
                                        onChange={(e) => setEditChildDraft(prev => ({ ...prev, label: e.target.value }))}
                                        placeholder="Libellé"
                                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                                      />
                                      <input
                                        type="text"
                                        value={editChildDraft.path}
                                        onChange={(e) => setEditChildDraft(prev => ({ ...prev, path: e.target.value }))}
                                        placeholder="/?categorie=..."
                                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono bg-white"
                                      />
                                      <select
                                        value={editChildDraft.categoryFilter}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setEditChildDraft(prev => ({
                                            ...prev,
                                            categoryFilter: val,
                                            subcategoryFilter: '',
                                            path: val ? buildCategoryPath(val) : prev.path
                                          }));
                                        }}
                                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                                      >
                                        <option value="">Catégorie : aucune</option>
                                        {categories.map(c => (
                                          <option key={c.id} value={c.name}>{c.name}</option>
                                        ))}
                                      </select>
                                      <select
                                        value={editChildDraft.subcategoryFilter}
                                        disabled={!editChildDraft.categoryFilter}
                                        onChange={(e) => {
                                          const subVal = e.target.value;
                                          setEditChildDraft(prev => ({
                                            ...prev,
                                            subcategoryFilter: subVal,
                                            path: prev.categoryFilter
                                              ? buildCategoryPath(prev.categoryFilter, subVal || undefined)
                                              : prev.path
                                          }));
                                        }}
                                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                                      >
                                        <option value="">Sous-catégorie : toutes</option>
                                        {(categories.find(c => c.name === editChildDraft.categoryFilter)?.subcategories || []).map(s => (
                                          <option key={s.id} value={s.name}>{s.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setEditingChildKey(null)}
                                        className="px-2.5 py-1 border border-slate-300 bg-white rounded-lg text-xs font-semibold"
                                      >
                                        Annuler
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditChild(item.id, child.id)}
                                        className="px-3 py-1 bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                                      >
                                        <Save className="w-3 h-3" /> Enregistrer
                                      </button>
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={child.id}
                                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-xs text-slate-900 truncate">{child.label}</div>
                                    <div className="text-[11px] font-mono text-blue-700 truncate">{child.path}</div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleMoveChild(item.id, cIdx, 'up')}
                                      disabled={cIdx === 0}
                                      className="p-1 border border-slate-200 bg-white rounded disabled:opacity-30 text-slate-600"
                                      title="Monter"
                                    >
                                      <MoveUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleMoveChild(item.id, cIdx, 'down')}
                                      disabled={cIdx === children.length - 1}
                                      className="p-1 border border-slate-200 bg-white rounded disabled:opacity-30 text-slate-600"
                                      title="Descendre"
                                    >
                                      <MoveDown className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => startEditChild(item.id, child)}
                                      className="px-2 py-1 bg-white border border-slate-200 hover:bg-blue-50 text-blue-800 rounded text-[11px] font-semibold inline-flex items-center gap-1"
                                    >
                                      <Edit3 className="w-3 h-3" /> Modifier
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleChildActive(item.id, child.id)}
                                      className={`px-2 py-1 rounded text-[11px] font-semibold ${
                                        child.active
                                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                                      }`}
                                    >
                                      {child.active ? 'Affiché' : 'Masqué'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteChild(item.id, child.id)}
                                      className="p-1 border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 rounded"
                                      title="Supprimer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Add Child Sub-item inline form */}
                        <div className="p-3 bg-slate-50/80 border border-dashed border-slate-300 rounded-xl space-y-2">
                          <div className="text-[11px] font-semibold text-slate-700">
                            + Ajouter une sous-catégorie / sous-rubrique dans « {item.label} »
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                            <input
                              type="text"
                              value={childDraft.label}
                              onChange={(e) => updateChildDraft(item.id, { label: e.target.value })}
                              placeholder="Libellé (ex: Sérums Visage)"
                              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                            />
                            <select
                              value={childDraft.categoryFilter}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateChildDraft(item.id, {
                                  categoryFilter: val,
                                  subcategoryFilter: '',
                                  path: val ? buildCategoryPath(val) : childDraft.path,
                                  label: !childDraft.label.trim() && val ? val : childDraft.label
                                });
                              }}
                              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                            >
                              <option value="">Catégorie (optionnel)</option>
                              {categories.map(c => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                              ))}
                            </select>
                            <select
                              value={childDraft.subcategoryFilter}
                              disabled={!childDraft.categoryFilter || !draftCatObj?.subcategories?.length}
                              onChange={(e) => {
                                const subVal = e.target.value;
                                updateChildDraft(item.id, {
                                  subcategoryFilter: subVal,
                                  path: childDraft.categoryFilter
                                    ? buildCategoryPath(childDraft.categoryFilter, subVal || undefined)
                                    : childDraft.path,
                                  label:
                                    subVal && (!childDraft.label.trim() || childDraft.label === childDraft.categoryFilter)
                                      ? subVal
                                      : childDraft.label
                                });
                              }}
                              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white disabled:bg-slate-100"
                            >
                              <option value="">Sous-catégorie (optionnel)</option>
                              {(draftCatObj?.subcategories || []).map(s => (
                                <option key={s.id} value={s.name}>{s.name}</option>
                              ))}
                            </select>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={childDraft.path}
                                onChange={(e) => updateChildDraft(item.id, { path: e.target.value })}
                                placeholder="/?categorie=..."
                                className="flex-1 min-w-0 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono bg-white"
                              />
                              <button
                                type="button"
                                disabled={savingMenu}
                                onClick={() => handleAddChild(item.id)}
                                className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold shrink-0 inline-flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" /> Ajouter
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SUB-TAB 2: CATALOG CATEGORIES & SUBCATEGORIES                */}
      {/* ============================================================ */}
      {subTab === 'categories' && (
        <div className="space-y-6">
          <form onSubmit={handleAddCategory} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
              Ajouter une nouvelle catégorie au catalogue
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Ex : Aromathérapie, Dermocosmétique Homme, Trousse Voyage..."
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
              <button
                type="submit"
                disabled={savingCats}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter la catégorie</span>
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 font-semibold text-xs text-slate-700 bg-slate-50 flex items-center justify-between">
              <span>Catégories &amp; Sous-catégories produits ({categories.length})</span>
              {savingCats && <span className="text-blue-600 font-medium animate-pulse">Enregistrement...</span>}
            </div>
            <div className="divide-y divide-slate-200">
              {categories.map((cat, idx) => (
                <div key={cat.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Tag className="w-4 h-4 text-blue-700 shrink-0" />
                      {editingCatId === cat.id ? (
                        <div className="flex items-center gap-2 flex-1 max-w-md">
                          <input
                            type="text"
                            value={editCatName}
                            onChange={(e) => setEditCatName(e.target.value)}
                            className="flex-1 px-2.5 py-1.5 border border-blue-300 rounded-lg text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditCategory(cat.id)}
                            className="px-3 py-1.5 bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" /> OK
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="p-1.5 border border-slate-200 rounded-lg text-slate-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 text-sm">{cat.name}</span>
                          <span className="ml-2 text-xs text-slate-500">
                            ({cat.subcategories.length} sous-catégorie{cat.subcategories.length > 1 ? 's' : ''})
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveCategory(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                        title="Monter"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveCategory(idx, 'down')}
                        disabled={idx === categories.length - 1}
                        className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                        title="Descendre"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditCatName(cat.name);
                        }}
                        className="px-2.5 py-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Renommer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCategory(cat.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                          cat.active
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {cat.active ? 'Active' : 'Masquée'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1.5 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg text-xs"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Nested Subcategories */}
                  <div className="ml-3 sm:ml-7 pl-4 border-l-2 border-slate-200 space-y-2">
                    {cat.subcategories.map((sub, sIdx) => {
                      const subKey = `${cat.id}:${sub.id}`;
                      return (
                        <div
                          key={sub.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          {editingSubKey === subKey ? (
                            <div className="flex items-center gap-2 flex-1 max-w-sm">
                              <input
                                type="text"
                                value={editSubName}
                                onChange={(e) => setEditSubName(e.target.value)}
                                className="flex-1 px-2.5 py-1 border border-blue-300 rounded text-xs bg-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveEditSubcategory(cat.id, sub.id)}
                                className="px-2.5 py-1 bg-blue-700 text-white rounded text-xs font-semibold"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingSubKey(null)}
                                className="px-2 py-1 border border-slate-200 bg-white rounded text-xs"
                              >
                                Annuler
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-slate-800">{sub.name}</span>
                          )}

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveSubcategory(cat.id, sIdx, 'up')}
                              disabled={sIdx === 0}
                              className="p-1 border border-slate-200 bg-white rounded disabled:opacity-30 text-slate-600"
                              title="Monter"
                            >
                              <MoveUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveSubcategory(cat.id, sIdx, 'down')}
                              disabled={sIdx === cat.subcategories.length - 1}
                              className="p-1 border border-slate-200 bg-white rounded disabled:opacity-30 text-slate-600"
                              title="Descendre"
                            >
                              <MoveDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSubKey(subKey);
                                setEditSubName(sub.name);
                              }}
                              className="px-2 py-1 bg-white border border-slate-200 hover:bg-blue-50 text-blue-800 rounded text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" /> Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSubcategory(cat.id, sub.id)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold ${
                                sub.active
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {sub.active ? 'Active' : 'Masquée'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubcategory(cat.id, sub.id)}
                              className="p-1 border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 rounded"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={newSubNames[cat.id] || ''}
                        onChange={(e) => setNewSubNames(prev => ({ ...prev, [cat.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSubcategory(cat.id);
                          }
                        }}
                        placeholder={`Nouvelle sous-catégorie dans « ${cat.name} »...`}
                        className="flex-1 max-w-md px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                      />
                      <button
                        type="button"
                        disabled={savingCats}
                        onClick={() => handleAddSubcategory(cat.id)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Ajouter sous-catégorie
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
