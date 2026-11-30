import React from 'react';
import { Clock, MapPin, BadgeCheck, Heart, Share2 } from 'lucide-react';
import StarRating from '@/components/ui/StarRating';
import type { Service } from '@/lib/mockData';

export default function ServiceSummary({ service }: { service: Service }) {
  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
            {service.category}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold leading-tight text-foreground md:text-3xl">
            {service.title}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            aria-label="Save to favorites"
            className="rounded-lg border border-input bg-card p-2.5 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
          >
            <Heart size={17} />
          </button>
          <button
            aria-label="Share this service"
            className="rounded-lg border border-input bg-card p-2.5 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
          >
            <Share2 size={17} />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="flex items-center gap-2">
          <StarRating value={service.rating} size={16} />
          <span className="font-bold text-foreground tabular">{service.rating}</span>
          <a href="#reviews" className="text-muted-foreground underline-offset-2 hover:underline tabular">
            {service.reviewCount} reviews
          </a>
        </span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Clock size={15} /> {service.durationMin} minutes
        </span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin size={15} /> {service.location}
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-success">
          <BadgeCheck size={15} /> Verified provider
        </span>
      </div>

      <p className="mt-5 max-w-3xl text-base leading-relaxed text-card-foreground">
        {service.description || 'The provider has not added a description for this service yet.'}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {service.tags.map((t) => (
          <span
            key={`tag-${t}`}
            className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-card-foreground"
          >
            {t}
          </span>
        ))}
      </div>
    </section>
  );
}