import React, { useEffect, useState, useCallback } from 'react';
import { Star, ExternalLink, MapPin, MessageSquarePlus } from 'lucide-react';
import { io } from 'socket.io-client';
import { GoogleMapsReviewsResponse } from '../types';

export const GoogleMapsReviewsSection: React.FC = () => {
  const [data, setData] = useState<GoogleMapsReviewsResponse | null>(null);

  const fetchReviews = useCallback(() => {
    fetch('/api/google-reviews')
      .then(r => r.json())
      .then((payload: GoogleMapsReviewsResponse) => {
        if (payload && payload.config) {
          setData(payload);
        }
      })
      .catch(() => {
        // Silently ignore network errors on storefront widget
      });
  }, []);

  useEffect(() => {
    fetchReviews();
    const socket = io();
    socket.on('google-reviews-updated', () => {
      fetchReviews();
    });
    return () => {
      socket.disconnect();
    };
  }, [fetchReviews]);

  if (!data || !data.config.enabled || !data.place || data.reviews.length === 0) {
    return null;
  }

  const { config, place, reviews } = data;

  return (
    <section className="mt-12 sm:mt-16 bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
      <div className="p-6 sm:p-8 lg:p-10 space-y-8">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-100 pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-800 uppercase tracking-wider">
              <MapPin className="w-4 h-4 text-blue-700" />
              <span>Avis certifiés Google Maps</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {config.sectionTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {config.sectionSubtitle}
            </p>
          </div>

          {/* Aggregate Google Rating Box */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4 shrink-0">
            <div className="text-center pr-4 border-r border-slate-200">
              <div className="text-3xl font-black text-slate-900 tabular-nums leading-none">
                {place.rating.toFixed(1)}
              </div>
              <div className="flex items-center justify-center gap-0.5 text-amber-400 mt-1.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < Math.round(place.rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[11px] font-semibold text-slate-500 mt-1 tabular-nums">
                {place.userRatingCount} avis Google
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {config.showWriteReviewButton && place.writeAReviewUri && (
                <a
                  href={place.writeAReviewUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Laisser un avis sur Google</span>
                </a>
              )}
              {config.showAllReviewsLink && place.reviewsUri && (
                <a
                  href={place.reviewsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Voir tous les avis</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Reviews Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {reviews.map(rev => (
            <article
              key={rev.name}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {rev.authorPhotoUri ? (
                      <img
                        src={rev.authorPhotoUri}
                        alt={rev.authorName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {rev.authorName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      {rev.authorUri ? (
                        <a
                          href={rev.authorUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-slate-900 hover:text-blue-700 hover:underline truncate block"
                        >
                          {rev.authorName}
                        </a>
                      ) : (
                        <div className="text-xs font-bold text-slate-900 truncate">{rev.authorName}</div>
                      )}
                      <div className="text-[11px] text-slate-400 truncate">
                        {rev.relativePublishTimeDescription}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded shrink-0">
                    Google
                  </span>
                </div>

                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < Math.round(rev.rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>

                {rev.text && (
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed line-clamp-5">
                    « {rev.text} »
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-[11px] text-slate-400">
                <span>Publié sur Google Maps</span>
                {rev.googleMapsUri && (
                  <a
                    href={rev.googleMapsUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    Lire l’avis <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* Attribution footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
          <span>
            Fiche officielle : <strong className="text-slate-600">{place.displayName}</strong>
            {place.formattedAddress ? ` — ${place.formattedAddress}` : ''}
          </span>
          <span>Données fournies en direct par Google Maps Platform</span>
        </div>
      </div>
    </section>
  );
};
