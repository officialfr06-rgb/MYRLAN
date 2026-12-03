import React, { useState, useEffect } from 'react';
import {
  BookOpen, Plus, Edit3, Trash2, Save, X, ArrowLeft, Clock, User, CheckCircle2, ShieldCheck, Sparkles, Building2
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
    content: `L’acide hyaluronique est l’actif incontournable pour maintenir l’hydratation et le rebondi de la peau. Mais toutes les formules ne se valent pas.

### Haut poids vs bas poids moléculaire
L’acide hyaluronique de haut poids moléculaire reste en surface pour former un voile hydratant protecteur immédiat. Celui de bas poids moléculaire pénètre plus profondément dans l’épiderme pour stimuler la souplesse cutanée.

### La règle d’or : l’appliquer sur peau humide
Molécule capable de retenir jusqu’à 1 000 fois son poids en eau, l’acide hyaluronique donne de meilleurs résultats lorsqu’il est appliqué sur une peau légèrement brumisée.`,
    published: true
  }
];

export const AdminBlogEditor: React.FC<AdminBlogEditorProps> = ({ showToast }) => {
  const [posts, setPosts] = useState<BlogPost[]>(INITIAL_BLOG_POSTS);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authFetch('/api/admin/blog')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data?.posts) && data.posts.length > 0) {
          setPosts(data.posts);
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!editingPost) return;
    if (!editingPost.title.trim() || !editingPost.content.trim()) {
      showToast('Le titre et le contenu de l’article sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      const exists = posts.some(p => p.id === editingPost.id);
      const updated = exists
        ? posts.map(p => (p.id === editingPost.id ? editingPost : p))
        : [editingPost, ...posts];

      const res = await authFetch('/api/admin/blog', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posts: updated })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.posts)) {
        setPosts(data.posts);
        showToast('Article enregistré avec succès.');
        setEditingPost(null);
      } else {
        showToast(data.error || 'Erreur lors de l’enregistrement.');
      }
    } catch {
      showToast('Erreur réseau.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet article ?')) return;
    try {
      const updated = posts.filter(p => p.id !== id);
      const res = await authFetch('/api/admin/blog', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posts: updated })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.posts)) {
        setPosts(data.posts);
        showToast('Article supprimé.');
      }
    } catch {
      showToast('Erreur réseau.');
    }
  };

  const handleCreateNew = () => {
    const newPost: BlogPost = {
      id: `post-${Date.now().toString(36)}`,
      slug: `nouvel-article-${Math.floor(10 + Math.random() * 89)}`,
      title: 'Nouvel article parapharmacie ou histoire de l’entreprise',
      category: 'Conseils & Actualités',
      author: 'Équipe Myrlan Draguignan',
      date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
      readTime: '4 min de lecture',
      summary: 'Résumé court de l’article affiché dans les listes de conseils.',
      content: 'Rédigez ici le contenu complet de votre article...',
      published: true
    };
    setEditingPost(newPost);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-700" />
            <span>Gestion du Blog &amp; Histoire de l’Entreprise</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Publiez des articles conseils, des dossiers dermo-cosmétiques et l’histoire de la parapharmacie Myrlan à Draguignan.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateNew}
          className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Rédiger un article</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-xs text-slate-700 bg-slate-50">
          Articles publiés &amp; Pages d’histoire ({posts.length})
        </div>
        <div className="divide-y divide-slate-100">
          {posts.map(post => (
            <div key={post.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px]">
                    {post.category}
                  </span>
                  <span className="text-xs text-slate-400">{post.date} • {post.readTime}</span>
                </div>
                <div className="font-bold text-slate-900 text-sm mt-1 truncate">{post.title}</div>
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{post.summary}</div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingPost(post)}
                  className="px-3 py-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Modifier
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(post.id)}
                  className="p-2 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg text-xs"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editingPost && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white sticky top-0 z-20">
              <h3 className="font-bold text-sm">Édition d’Article / Histoire</h3>
              <button onClick={() => setEditingPost(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Titre de l’article</label>
                  <input
                    type="text"
                    value={editingPost.title}
                    onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Catégorie</label>
                  <input
                    type="text"
                    value={editingPost.category}
                    onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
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
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Temps de lecture</label>
                  <input
                    type="text"
                    value={editingPost.readTime}
                    onChange={(e) => setEditingPost({ ...editingPost, readTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Résumé court</label>
                <input
                  type="text"
                  value={editingPost.summary}
                  onChange={(e) => setEditingPost({ ...editingPost, summary: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contenu complet (Markdown / Paragraphes)</label>
                <textarea
                  rows={10}
                  value={editingPost.content}
                  onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg leading-relaxed font-sans"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                onClick={() => setEditingPost(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-xl"
              >
                Annuler
              </button>
              <button
                disabled={saving}
                onClick={handleSave}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-xl inline-flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
