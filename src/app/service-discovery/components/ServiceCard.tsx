import React from 'react';
import Link from 'next/link';
import { Clock, MapPin, CalendarClock } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import StarRating from '@/components/ui/StarRating';
import type { Service } from '@/lib/mockData';

export default function ServiceCard({ service }: { service: Service }) {
  return (
    <Link
      href={`/service-details?id=${encodeURIComponent(service.id)}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg active:scale-[0.99]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-foreground">
        <AppImage
          src={service.image}
          alt={service.alt}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-card px-2.5 py-1 text-[11px] font-bold text-card-foreground">
          {service.category}
        </span>
        {service.featured && (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
            Top pick
          </span>
        )}
        <span className="absolute bottom-3 right-3 rounded-lg bg-card px-2.5 py-1 text-sm font-extrabold text-card-foreground tabular">
          ${service.price}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-card-foreground transition-colors group-hover:text-primary">
          {service.title}
        </h3>

        <div className="mt-2.5 flex items-center gap-2.5">
          <AppImage
            src={service.providerImage}
            alt={service.providerAlt}
            width={28}
            height={28}
            className="h-7 w-7 rounded-full object-cover"
          />
          <span className="truncate text-sm font-medium text-muted-foreground">
            {service.providerName}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <StarRating value={service.rating} />
          <span className="text-sm font-bold text-card-foreground tabular">{service.rating}</span>
          <span className="text-xs text-muted-foreground tabular">({service.reviewCount})</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock size={13} /> {service.durationMin} min
          </span>
          <span className="flex items-center gap-1">
            <MapPin size={13} /> {service.location}
          </span>
        </div>

        <div className="mt-auto flex items-center gap-1.5 border-t border-border pt-3 text-xs font-semibold text-success mt-4">
          <CalendarClock size={14} /> Next: {service.nextAvailable}
        </div>
      </div>
    </Link>
  );
}