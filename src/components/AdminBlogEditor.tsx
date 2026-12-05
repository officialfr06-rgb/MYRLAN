import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen, Plus, Edit3, Trash2, Save, X, Eye, EyeOff, Upload, RefreshCw, AlertCircle, Image as ImageIcon
} from 'lucide-react';
import { authFetch } from '../utils/authToken';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
  summary: string;
  content: string;
  image?: string;
  published: boolean;
}

interface AdminBlogEditorProps {
  showToast: (msg: string) => void;
}

const BLOG_CATEGORY_SUGGESTIONS = [
  'Histoire & Engagements',
  'Dermo-Cosmétique',
  'Protection Solaire',
  'Micronutrition',
  'Bébé',
  'Maquillage correcteur',
  'Conseils & Actualités'
];

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: 'history-myrlan',
    slug: 'histoire-de-la-parapharmacie-myrlan-draguignan',
    title: 'L’Histoire de la Parapharmacie Myrlan : De l’officine dracénoise aux soins d’experts en ligne',
    category: 'Histoire & Engagements',
    author: 'Dr. Myriam Lans, Fondatrice & Pharmacienne',
    date: '15 novembre 2026',
    readTime: '6 min de lecture',
    summary: 'Fondée au 6 boulevard Général Leclerc à Draguignan, notre parapharmacie s’engage chaque jour pour l’accessibilité des meilleurs laboratoires dermo-cosmétiques.',
    content: `Fondée en 2018 au cœur de Draguignan (Var) par une équipe de pharmaciens passionnés, la Parapharmacie Myrlan est née d’une conviction simple : la santé de la peau et le bien-être au naturel méritent un conseil de proximité rigoureux, allié à la praticité du numérique.

### Nos débuts au 6 boulevard Général Leclerc
Dès l'ouverture de notre officine dracénoise, notre volonté a été de sélectionner uniquement les plus grands laboratoires officiels (La Roche-Posay, Avène, Bioderma, Nuxe, Caudalie, CeraVe, Sanoflore...) et de garantir une traçabilité irréprochable de chaque flacon et de chaque boîte de compléments alimentaires.

### L’évolution vers le service en ligne
Face à la demande de nos patients souhaitant retrouver leurs conseils personnalisés et leurs routines dermo-cosmétiques favorites depuis chez eux, nous avons développé notre plateforme en ligne. Elle intègre des outils uniques :
- Le Décodeur d’étiquettes INCI pour décrypter vos formules en un clin d’œil.
- Le Créateur de Routine Matin / Soir avec remise pack -10%.
- Le Click & Collect Express permettant de déposer une photo de votre ordonnance ou de votre liste pour une préparation immédiate au comptoir.

### Nos engagements pour l'avenir
Aujourd'hui, l'équipe Myrlan continue d'évoluer en vous garantissant un service humain, des prix justes et une conservation thermique rigoureuse de tous vos produits de santé et de beauté.`,
    published: true
  },
  {
    id: 'hyaluronic-acid',
    slug: 'comment-bien-choisir-et-appliquer-son-serum-acide-hyaluronique',
    title: 'Comment bien choisir et appliquer son sérum à l’acide hyaluronique ?',
    category: 'Dermo-Cosmétique',
    author: 'Claire Moreau, Experte Dermo-Cosmétique',
    date: '18 novembre 2026',
    readTime: '4 min de lecture',
    summary: 'Poids moléculaire, concentration idéale et gestes d’application pour une peau visiblement repulpée sans tiraillement.',
    content: `### Haut poids vs bas poids moléculaire : quelle différence ?
L’acide hyaluronique de haut poids moléculaire reste en surface pour former un voile hydratant protecteur immédiat. Celui de bas poids moléculaire pénètre plus profondément dans l’épiderme pour stimuler la souplesse cutanée et lisser les ridules de déshydratation.

### La règle d’or : l’appliquer sur peau humide
Molécule hygroscopique capable de retenir jusqu’à 1 000 fois son poids en eau, l’acide hyaluronique donne de meilleurs résultats lorsqu’il est appliqué sur une peau légèrement brumisée, suivi immédiatement d’une crème hydratante pour sceller l’hydratation.

### Compatibilité avec les autres actifs
Il s’associe sans risque avec la vitamine C le matin, le rétinol le soir et la niacinamide pour apaiser les rougeurs des peaux sensibles.`,
    published: true
  },
  {
    id: 'uv-protection',
    slug: 'proteger-sa-peau-des-uva-et-uvb-toute-lannee',
    title: 'Protéger sa peau des UVA et UVB toute l’année : le guide expert',
    category: 'Protection Solaire',
    author: 'Claire Moreau, Experte Dermo-Cosmétique',
    date: '10 novembre 2026',
    readTime: '5 min de lecture',
    summary: 'Pourquoi les UVA traversent les nuages et les vitres, et comment choisir un SPF 50+ agréable au quotidien.',
    content: `### UVA, UVB et lumière bleue
Si les UVB sont responsables des coups de soleil en été, les UVA représentent 95% des UV qui atteignent la surface terrestre toute l’année. Ils pénètrent jusqu’au derme et accélèrent le photovieillissement et les taches pigmentaires.

### Quelle quantité appliquer réellement ?
Pour obtenir la protection affichée sur le flacon (SPF 50+), la règle des deux doigts sur le visage et le cou reste la référence dermatologique. Renouvelez toutes les 2 heures en cas d’exposition directe.`,
    published: true
  },
  {
    id: 'magnesium-fatigue',
    slug: 'fatigue-passagere-stress-et-sommeil-cure-magnesium',
    title: 'Fatigue passagère, stress et sommeil : bien réussir sa cure de magnésium',
    category: 'Micronutrition',
    author: 'Thomas Girard, Conseiller Micronutrition',
    date: '4 novembre 2026',
    readTime: '4 min de lecture',
    summary: 'Comment distinguer les sels de magnésium (marin, bisglycinate) et l’importance des cofacteurs B6 et taurine.',
    content: `### Pourquoi la vitamine B6 est-elle indispensable ?
La vitamine B6 facilite l’absorption cellulaire du magnésium et participe à la synthèse des neurotransmetteurs impliqués dans la détente nerveuse. Une cure efficace s’étend généralement sur 1 à 3 mois.

### Tolérance digestive et moment de prise
Privilégiez la prise au cours du repas du matin ou du midi avec un grand verre d’eau pour optimiser l’assimilation et éviter tout inconfort digestif.`,
    published: true
  },
  {
    id: 'baby-skin',
    slug: 'prendre-soin-de-la-peau-fragile-du-nourrisson',
    title: 'Prendre soin de la peau fragile du nourrisson dès la naissance',
    category: 'Bébé',
    author: 'Sophie Laurent, Conseillère Bébé & Maman',
    date: '29 octobre 2026',
    readTime: '3 min de lecture',
    summary: 'Les réflexes simples pour préserver le film hydrolipidique immature des tout-petits lors du bain et de l’hydratation.',
    content: `### Des formules minimalistes sans parfum agressif
La peau du bébé est plus fine et plus perméable que celle de l’adulte. Choisissez des soins lavants sans savon à pH physiologique et des laits corporels enrichis en calendula ou amande douce.

### Température du bain et séchage
Maintenez l’eau autour de 37°C, limitez le bain à 5–10 minutes et séchez en tamponnant délicatement avant d’appliquer un lait hydratant.`,
    published: true
  }
];

function slugifyBlogTitle(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export const AdminBlogEditor: React.FC<AdminBlogEditorProps> = ({ showToast }) => {
  const [posts, setPosts] = useState<BlogPost[]>(INITIAL_BLOG_POSTS);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [isNewPost, setIsNewPost] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchAdminPosts = useCallback(async () => {
    setLoadingPosts(true);
    setLoadError(null);
    try {
      const res = await authFetch('/api/admin/blog');
      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok) {
        setLoadError(data?.error || `Impossible de charger les articles (HTTP ${res.status}).`);
        return;
      }
      if (Array.isArray(data?.posts)) {
        setPosts(data.posts);
      }
    } catch {
      setLoadError('Erreur de connexion au serveur lors du chargement des articles.');
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminPosts();
  }, [fetchAdminPosts]);

  const persistPosts = async (updatedList: BlogPost[], successMessage: string): Promise<boolean> => {
    setSaving(true);
    setModalError(null);
    try {
      const res = await authFetch('/api/admin/blog', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posts: updatedList })
      });
      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok || !data?.success) {
        const msg = data?.error || `Erreur serveur (HTTP ${res.status}) lors de l’enregistrement.`;
        setModalError(msg);
        showToast(msg);
        return false;
      }
      if (Array.isArray(data.posts)) {
        setPosts(data.posts);
      } else {
        setPosts(updatedList);
      }
      showToast(successMessage);
      return true;
    } catch {
      const msg = 'Erreur réseau lors de l’enregistrement de l’article.';
      setModalError(msg);
      showToast(msg);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingPost) return;

    const cleanTitle = editingPost.title.trim();
    const cleanContent = editingPost.content.trim();
    if (!cleanTitle || !cleanContent) {
      const msg = 'Le titre et le contenu de l’article sont obligatoires.';
      setModalError(msg);
      showToast(msg);
      return;
    }

    const baseSlug = slugifyBlogTitle(editingPost.slug || cleanTitle) || `article-${Date.now().toString(36)}`;
    const normalizedPost: BlogPost = {
      ...editingPost,
      title: cleanTitle,
      slug: baseSlug,
      category: editingPost.category.trim() || 'Conseils & Actualités',
      author: editingPost.author.trim() || 'Équipe Myrlan',
      date: editingPost.date.trim() || new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
      readTime: editingPost.readTime.trim() || '4 min de lecture',
      summary: editingPost.summary.trim() || cleanContent.slice(0, 140),
      content: cleanContent,
      ...(editingPost.image?.trim() ? { image: editingPost.image.trim() } : { image: undefined }),
      published: editingPost.published !== false
    };

    const exists = posts.some(p => p.id === normalizedPost.id);
    const updated = exists
      ? posts.map(p => (p.id === normalizedPost.id ? normalizedPost : p))
      : [normalizedPost, ...posts];

    const ok = await persistPosts(
      updated,
      exists ? 'Article modifié avec succès.' : 'Nouvel article ajouté et enregistré.'
    );
    if (ok) {
      setEditingPost(null);
      setIsNewPost(false);
      setModalError(null);
    }
  };

  const handleTogglePublished = async (post: BlogPost) => {
    const updated = posts.map(p =>
      p.id === post.id ? { ...p, published: !p.published } : p
    );
    await persistPosts(
      updated,
      post.published ? 'Article passé en brouillon (masqué).' : 'Article publié sur le site.'
    );
  };

  const handleConfirmDelete = async (id: string) => {
    const updated = posts.filter(p => p.id !== id);
    const ok = await persistPosts(updated, 'Article supprimé.');
    if (ok) {
      setConfirmDeleteId(null);
    }
  };

  const handleCreateNew = () => {
    const newId = `post-${Date.now().toString(36)}`;
    const newPost: BlogPost = {
      id: newId,
      slug: `nouvel-article-${Math.floor(10 + Math.random() * 89)}`,
      title: '',
      category: 'Conseils & Actualités',
      author: 'Équipe Myrlan Draguignan',
      date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
      readTime: '4 min de lecture',
      summary: '',
      content: '',
      image: '',
      published: true
    };
    setIsNewPost(true);
    setSlugTouched(false);
    setModalError(null);
    setEditingPost(newPost);
  };

  const handleStartEdit = (post: BlogPost) => {
    setIsNewPost(false);
    setSlugTouched(true);
    setModalError(null);
    setEditingPost({ ...post, image: post.image || '' });
  };

  const handleImageUpload = async (file: File) => {
    if (!editingPost) return;
    setUploadingImage(true);
    setModalError(null);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await authFetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok && data?.success && data?.url) {
        setEditingPost(prev => (prev ? { ...prev, image: data.url } : null));
        showToast('Image téléversée.');
      } else {
        setModalError(data?.error || 'Impossible de téléverser cette image.');
      }
    } catch {
      setModalError('Erreur réseau lors du téléversement de l’image.');
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-700" />
            <span>Gestion du Blog &amp; Histoire de l’Entreprise</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Ajoutez, modifiez, publiez ou masquez vos articles conseils, dossiers dermo-cosmétiques et l’histoire Myrlan.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchAdminPosts}
            disabled={loadingPosts}
            className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
            title="Actualiser la liste"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingPosts ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualiser</span>
          </button>
          <button
            type="button"
            onClick={handleCreateNew}
            className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Rédiger un article</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={fetchAdminPosts}
            className="px-3 py-1 bg-white border border-rose-200 rounded-lg font-semibold hover:bg-rose-100 shrink-0"
          >
            Réessayer
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-xs text-slate-700 bg-slate-50 flex items-center justify-between">
          <span>Articles publiés &amp; Dossiers ({posts.length})</span>
          {saving && <span className="text-blue-600 animate-pulse">Enregistrement...</span>}
        </div>

        {posts.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-700">Aucun article pour le moment</p>
            <p className="text-xs text-slate-500">Cliquez sur « Rédiger un article » pour publier votre premier guide.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {posts.map(post => (
              <div key={post.id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {post.image ? (
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0 hidden sm:block"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-blue-50 border border-blue-100 hidden sm:flex items-center justify-center text-blue-700 shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px]">
                        {post.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          post.published !== false
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {post.published !== false ? 'Publié' : 'Brouillon'}
                      </span>
                      <span className="text-xs text-slate-400">{post.date} • {post.readTime}</span>
                    </div>
                    <div className="font-bold text-slate-900 text-sm mt-1 truncate">{post.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{post.summary}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleTogglePublished(post)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border ${
                      post.published !== false
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                    }`}
                    title={post.published !== false ? 'Passer en brouillon' : 'Publier cet article'}
                  >
                    {post.published !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{post.published !== false ? 'Publié' : 'Masqué'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(post)}
                    className="px-3 py-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Modifier
                  </button>

                  {confirmDeleteId === post.id ? (
                    <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg p-1">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleConfirmDelete(post.id)}
                        className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-bold"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 bg-white border border-slate-200 text-slate-600 rounded text-[11px] font-semibold"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(post.id)}
                      className="p-2 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg text-xs"
                      title="Supprimer cet article"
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

      {editingPost && (
        <div className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white sticky top-0 z-20">
              <h3 className="font-bold text-sm">
                {isNewPost ? 'Rédiger un nouvel article' : 'Modifier l’article'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-xs">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Titre de l’article <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingPost.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setEditingPost(prev => {
                        if (!prev) return null;
                        return {
                          ...prev,
                          title: nextTitle,
                          ...(isNewPost && !slugTouched
                            ? { slug: slugifyBlogTitle(nextTitle) || prev.slug }
                            : {})
                        };
                      });
                    }}
                    placeholder="Ex : Comment choisir votre crème solaire SPF 50+ ?"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Catégorie</label>
                  <input
                    type="text"
                    list="blog-category-suggestions"
                    value={editingPost.category}
                    onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })}
                    placeholder="Ex : Dermo-Cosmétique"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                  <datalist id="blog-category-suggestions">
                    {BLOG_CATEGORY_SUGGESTIONS.map(c => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Slug URL</label>
                  <input
                    type="text"
                    value={editingPost.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setEditingPost({ ...editingPost, slug: e.target.value });
                    }}
                    placeholder="mon-article-conseil"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Auteur</label>
                  <input
                    type="text"
                    value={editingPost.author}
                    onChange={(e) => setEditingPost({ ...editingPost, author: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Date affichée</label>
                    <input
                      type="text"
                      value={editingPost.date}
                      onChange={(e) => setEditingPost({ ...editingPost, date: e.target.value })}
                      placeholder="Ex : 5 décembre 2026"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Temps de lecture</label>
                    <input
                      type="text"
                      value={editingPost.readTime}
                      onChange={(e) => setEditingPost({ ...editingPost, readTime: e.target.value })}
                      placeholder="4 min de lecture"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Image d’illustration (optionnel)</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editingPost.image || ''}
                    onChange={(e) => setEditingPost({ ...editingPost, image: e.target.value })}
                    placeholder="https://... ou /uploads/..."
                    className="flex-1 min-w-[200px] px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                  <label className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'Envoi...' : 'Importer'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {editingPost.image && (
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50 flex items-center justify-center">
                      <img src={editingPost.image} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}
                  {!editingPost.image && (
                    <div className="w-10 h-10 rounded-lg border border-dashed border-slate-200 shrink-0 bg-slate-50 flex items-center justify-center text-slate-400">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Résumé court</label>
                <input
                  type="text"
                  value={editingPost.summary}
                  onChange={(e) => setEditingPost({ ...editingPost, summary: e.target.value })}
                  placeholder="Phrase d’accroche affichée dans la liste des conseils..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">
                    Contenu complet <span className="text-rose-600">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Astuce : commencez une ligne par « ### Mon titre » pour créer une section
                  </span>
                </div>
                <textarea
                  rows={10}
                  required
                  value={editingPost.content}
                  onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
                  placeholder="Rédigez votre article ici..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg leading-relaxed font-sans"
                />
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={editingPost.published !== false}
                  onChange={(e) => setEditingPost({ ...editingPost, published: e.target.checked })}
                  className="rounded border-slate-300 text-blue-700"
                />
                <span className="font-semibold text-slate-700">
                  Publier immédiatement dans la rubrique « Conseils Beauté &amp; Santé »
                </span>
              </label>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 sticky bottom-0 z-10">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="px-4 py-2 border border-slate-200 bg-white text-slate-700 font-semibold rounded-xl"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-xl inline-flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
