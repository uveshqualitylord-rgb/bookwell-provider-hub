'use client';

import React, { useMemo, useState } from 'react';
import { ThumbsUp } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import StarRating from '@/components/ui/StarRating';
import { useStore } from '@/lib/mockStore';

interface ReviewsSectionProps {
  serviceId?: string;
  providerId?: string;
}

export default function ReviewsSection({ serviceId, providerId }: ReviewsSectionProps) {
  const { reviews: allReviews } = useStore();
  const reviews = useMemo(
    () =>
      allReviews.filter((r) =>
        serviceId ? r.serviceId === serviceId : providerId ? r.providerId === providerId : true
      ),
    [allReviews, serviceId, providerId]
  );

  const distribution = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((stars) => ({
        id: `d-${stars}`,
        stars,
        count: reviews.filter((r) => r.rating === stars).length,
      })),
    [reviews]
  );
  const total = reviews.length;
  const average = total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0;

  const [filter, setFilter] = useState<number | null>(null);
  const [helpful, setHelpful] = useState<Record<string, boolean>>({});

  const shown = filter ? reviews.filter((r) => r.rating === filter) : reviews;

  return (
    <section id="reviews" className="scroll-mt-24">
      <h2 className="text-xl font-bold text-foreground">Reviews</h2>

      {total === 0 ? (
        <div className="mt-4 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No reviews yet. Completed bookings can be reviewed from the customer dashboard.
        </div>
      ) : (
        <div className="mt-4 grid gap-6 rounded-2xl border border-border bg-card p-5 md:grid-cols-[200px_1fr] md:p-6">
          <div className="flex flex-col items-start justify-center">
            <p className="text-5xl font-extrabold text-card-foreground tabular">{average.toFixed(1)}</p>
            <div className="mt-2">
              <StarRating value={average} size={18} />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground tabular">{total} verified bookings</p>
          </div>
          <div className="space-y-2">
            {distribution.map((d) => {
              const pct = Math.round((d.count / total) * 100);
              return (
                <button
                  key={d.id}
                  onClick={() => setFilter(filter === d.stars ? null : d.stars)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-1 text-sm transition-colors ${
                    filter === d.stars ? 'bg-primary/10' : 'hover:bg-muted'
                  }`}
                >
                  <span className="w-8 text-left font-semibold text-card-foreground tabular">
                    {d.stars}★
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="w-10 text-right text-muted-foreground tabular">{d.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filter && (
        <p className="mt-4 text-sm text-muted-foreground">
          Showing {shown.length} {filter}-star {shown.length === 1 ? 'review' : 'reviews'} ·{' '}
          <button onClick={() => setFilter(null)} className="font-semibold text-primary hover:underline">
            Clear filter
          </button>
        </p>
      )}

      <ul className="mt-5 space-y-4">
        {shown.map((r) => (
          <li key={r.id} className="rounded-2xl border border-border bg-card p-5 animate-fade-in">
            <div className="flex items-start gap-3">
              <AppImage
                src={r.authorImage}
                alt={r.authorAlt}
                width={40}
                height={40}
                className="h-10 w-10 rounded-full object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-card-foreground">{r.author}</p>
                  <p className="text-xs text-muted-foreground">{r.date}</p>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <StarRating value={r.rating} />
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                    Verified booking
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-card-foreground">{r.text}</p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => setHelpful((h) => ({ ...h, [r.id]: !h[r.id] }))}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all duration-150 active:scale-95 ${
                      helpful[r.id]
                        ? 'border-primary bg-primary/10 text-primary' :'border-input text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    <ThumbsUp size={12} /> Helpful ({r.helpful + (helpful[r.id] ? 1 : 0)})
                  </button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}