import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen, ArrowLeft, Clock, UserCheck, ShoppingBag, Eye, Sparkles
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useShop } from '../context/ShopContext';
import { INITIAL_BLOG_POSTS, BlogPost } from '../components/AdminBlogEditor';

interface Article {
  id: string;
  category: string;
  title: string;
  date: string;
  readTime: string;
  author: string;
  summary: string;
  image?: string;
  sections: { heading: string; body: string }[];
  relatedKeywords: string[];
}

const ARTICLE_KEYWORD_MAP: Record<string, string[]> = {
  'hyaluronic-acid': ['Hyaluronique', 'Sérum', 'Visage'],
  'uv-protection': ['Solaire', 'SPF'],
  'magnesium-fatigue': ['Magnésium', 'Kératine', 'Complément'],
  'baby-skin': ['Bébé', 'Douche', 'Micellaire']
};

function parseBlogPostToArticle(post: BlogPost): Article {
  const raw = String(post.content || '').trim();
  const blocks = raw.split(/\n###\s+/);
  const sections: { heading: string; body: string }[] = [];

  blocks.forEach((block, idx) => {
    const trimmed = block.trim();
    if (!trimmed) return;
    if (idx === 0 && trimmed.startsWith('### ')) {
      const nlIdx = trimmed.indexOf('\n');
      const heading = (nlIdx === -1 ? trimmed.slice(4) : trimmed.slice(4, nlIdx)).trim();
      const body = nlIdx === -1 ? '' : trimmed.slice(nlIdx + 1).trim();
      sections.push({ heading, body });
      return;
    }
    if (idx === 0 && !raw.startsWith('###')) {
      sections.push({ heading: 'À retenir', body: trimmed });
      return;
    }
    const nlIndex = trimmed.indexOf('\n');
    if (nlIndex === -1) {
      sections.push({ heading: trimmed, body: '' });
    } else {
      sections.push({
        heading: trimmed.slice(0, nlIndex).trim(),
        body: trimmed.slice(nlIndex + 1).trim()
      });
    }
  });

  if (sections.length === 0 && raw) {
    sections.push({ heading: post.title, body: raw });
  }

  return {
    id: post.id,
    category: post.category || 'Conseils',
    title: post.title,
    date: post.date || '',
    readTime: post.readTime || '4 min de lecture',
    author: post.author || 'Équipe Myrlan',
    summary: post.summary || '',
    ...(post.image ? { image: post.image } : {}),
    sections,
    relatedKeywords:
      ARTICLE_KEYWORD_MAP[post.id] ||
      [post.category, ...post.title.split(' ').filter(w => w.length > 4).slice(0, 3)]
  };
}

export const AdviceBlogPage: React.FC = () => {
  const { products, addToCart, navigate, setSelectedProductForDetail, customPages } = useShop();
  const pageConfig = customPages.find(p => p.slug === 'conseils' && p.published);
  const heroSec = pageConfig?.sections.find(s => s.type === 'hero');
  const extraSecs = pageConfig ? pageConfig.sections.filter(s => s.type !== 'hero') : [];

  const [serverPosts, setServerPosts] = useState<BlogPost[]>(INITIAL_BLOG_POSTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  const [selectedArticleId, setSelectedArticleId] = useState<string>(INITIAL_BLOG_POSTS[0].id);

  useEffect(() => {
    fetch('/api/blog')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data?.posts)) {
          setServerPosts(data.posts);
          if (data.posts.length > 0) {
            setSelectedArticleId(prev =>
              data.posts.some((p: BlogPost) => p.id === prev) ? prev : data.posts[0].id
            );
          }
        }
      })
      .catch(() => {});

    const socket = io();
    socket.on('blog-updated', (updatedPosts: BlogPost[]) => {
      if (Array.isArray(updatedPosts)) {
        setServerPosts(updatedPosts);
        if (updatedPosts.length > 0) {
          setSelectedArticleId(prev =>
            updatedPosts.some(p => p.id === prev) ? prev : updatedPosts[0].id
          );
        }
      }
    });
    return () => {
      socket.disconnect();
    };
  }, []);

  const allArticles = useMemo(() => {
    return serverPosts.filter(p => p.published !== false).map(parseBlogPostToArticle);
  }, [serverPosts]);

  const categories = ['Tous', ...Array.from(new Set(allArticles.map(a => a.category)))];
  const visibleArticles = selectedCategory === 'Tous'
    ? allArticles
    : allArticles.filter(a => a.category === selectedCategory);

  const activeArticle = visibleArticles.find(a => a.id === selectedArticleId) || visibleArticles[0];

  const relatedProducts = activeArticle
    ? products.filter(p =>
        activeArticle.relatedKeywords.some(kw =>
          `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(kw.toLowerCase())
        )
      ).slice(0, 3)
    : [];

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-8">
      <button
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900"
      >
        <ArrowLeft className="w-4 h-4" /> Retour à la boutique
      </button>

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-sky-900 text-white rounded-3xl p-8 shadow-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 text-sky-200 text-xs font-bold rounded-full mb-3">
          <BookOpen className="w-3.5 h-3.5" /> {heroSec?.subheading || 'Dossiers Rédigés par nos Experts Parapharmacie'}
        </div>
        <h1 className="text-3xl font-black tracking-tight">{heroSec?.heading || 'Conseils Santé, Beauté & Prévention'}</h1>
        <p className="text-sm text-blue-200 mt-2 max-w-2xl whitespace-pre-line">
          {heroSec?.content || 'Des guides pratiques et fiables pour comprendre vos actifs, ajuster votre routine dermo-cosmétique et optimiser votre bien-être au quotidien.'}
        </p>
      </div>

      {extraSecs.map(sec => (
        <div key={sec.id} className="bg-white rounded-3xl border border-gray-200 p-6 space-y-2">
          <h2 className="font-black text-gray-900 text-lg">{sec.heading}</h2>
          {sec.subheading && <div className="text-xs font-semibold text-blue-700">{sec.subheading}</div>}
          <p className="text-sm text-gray-600 whitespace-pre-line">{sec.content}</p>
        </div>
      ))}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => {
              setSelectedCategory(cat);
              const first = (cat === 'Tous' ? allArticles : allArticles.filter(a => a.category === cat))[0];
              if (first) setSelectedArticleId(first.id);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedCategory === cat
                ? 'bg-blue-700 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {allArticles.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-blue-600 mx-auto" />
          <p className="font-bold text-gray-900 text-base">Aucun article publié pour le moment</p>
          <p className="text-xs text-gray-500">Revenez très bientôt pour découvrir nos nouveaux dossiers conseils.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            {visibleArticles.map(art => (
              <button
                key={art.id}
                onClick={() => setSelectedArticleId(art.id)}
                className={`w-full text-left p-5 rounded-2xl border transition-all space-y-2 ${
                  activeArticle?.id === art.id
                    ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-500/20'
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-blue-700 uppercase tracking-wider">{art.category}</span>
                  <span className="text-gray-400">{art.readTime}</span>
                </div>
                <h2 className="font-bold text-gray-900 text-sm leading-snug">{art.title}</h2>
                <p className="text-xs text-gray-500 line-clamp-2">{art.summary}</p>
              </button>
            ))}
          </div>

          {activeArticle && (
            <div className="lg:col-span-8 space-y-6">
              <article className="bg-white rounded-3xl border border-gray-200 p-8 space-y-6 shadow-xs">
                <div className="space-y-3 border-b border-gray-100 pb-6">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-800 font-bold rounded-lg">{activeArticle.category}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {activeArticle.readTime}</span>
                    <span>• {activeArticle.date}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">{activeArticle.title}</h2>
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                    <UserCheck className="w-4 h-4" /> Relu et validé par {activeArticle.author}
                  </div>
                </div>

                {activeArticle.image && (
                  <div className="rounded-2xl overflow-hidden border border-gray-100 max-h-80 bg-gray-50">
                    <img
                      src={activeArticle.image}
                      alt={activeArticle.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <p className="text-sm text-gray-700 font-medium bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  {activeArticle.summary}
                </p>

                <div className="space-y-6">
                  {activeArticle.sections.map((sec, idx) => (
                    <section key={idx} className="space-y-2">
                      <h3 className="text-base font-black text-gray-900">{sec.heading}</h3>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{sec.body}</p>
                    </section>
                  ))}
                </div>
              </article>

              {/* Related Products */}
              {relatedProducts.length > 0 && (
                <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
                  <h3 className="font-black text-gray-900 text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" /> Sélection recommandée pour cette fiche
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {relatedProducts.map(prod => (
                      <div key={prod.id} className="p-4 rounded-2xl border border-gray-200 bg-gray-50/50 flex flex-col justify-between gap-3">
                        <div
                          onClick={() => setSelectedProductForDetail(prod)}
                          className="cursor-pointer space-y-2"
                        >
                          <img src={prod.image} alt={prod.name} className="w-full aspect-square object-contain p-2 rounded-xl bg-white" />
                          <div className="text-[10px] font-bold text-blue-700 uppercase">{prod.brand}</div>
                          <h4 className="font-bold text-gray-900 text-xs line-clamp-2">{prod.name}</h4>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-gray-200/70">
                          <span className="font-black text-blue-800 text-sm tabular-nums">{prod.price.toFixed(2)} €</span>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => setSelectedProductForDetail(prod)}
                              className="p-2 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100"
                              title="Voir la fiche"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => addToCart(prod)}
                              disabled={prod.stock <= 0}
                              className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-300"
                              title="Ajouter au panier"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
