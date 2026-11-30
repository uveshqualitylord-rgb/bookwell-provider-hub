'use client';

import React from 'react';
import { SlidersHorizontal, Star } from 'lucide-react';
import Toggle from '@/components/ui/Toggle';

interface DiscoveryFiltersProps {
  maxPrice: number;
  onMaxPrice: (v: number) => void;
  minRating: number;
  onMinRating: (v: number) => void;
  onlineOnly: boolean;
  onOnlineOnly: (v: boolean) => void;
  onReset: () => void;
}

const ratingOptions = [
  { id: 'r-any', value: 0, label: 'Any rating' },
  { id: 'r-45', value: 4.5, label: '4.5 & up' },
  { id: 'r-48', value: 4.8, label: '4.8 & up' },
  { id: 'r-49', value: 4.9, label: '4.9 & up' },
];

export default function DiscoveryFilters({
  maxPrice,
  onMaxPrice,
  minRating,
  onMinRating,
  onlineOnly,
  onOnlineOnly,
  onReset,
}: DiscoveryFiltersProps) {
  return (
    <aside className="h-fit rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-24">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold text-card-foreground">
          <SlidersHorizontal size={16} className="text-primary" /> Filters
        </h2>
        <button
          onClick={onReset}
          className="text-xs font-semibold text-primary transition-opacity hover:opacity-75"
        >
          Reset
        </button>
      </div>

      <div className="space-y-6">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="price" className="text-sm font-semibold text-card-foreground">
              Max price
            </label>
            <span className="text-sm font-bold text-primary tabular">${maxPrice}</span>
          </div>
          <input
            id="price"
            type="range"
            min={20}
            max={1000}
            step={5}
            value={maxPrice}
            onChange={(e) => onMaxPrice(Number(e.target.value))}
            className="w-full accent-primary"
          />
          <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
            <span>$20</span>
            <span>$1000</span>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-card-foreground">Minimum rating</p>
          <div className="space-y-1.5">
            {ratingOptions.map((o) => (
              <label
                key={o.id}
                className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-sm transition-all duration-150 ${
                  minRating === o.value
                    ? 'border-primary bg-primary/5 text-primary' :'border-transparent text-card-foreground hover:bg-muted'
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    name="rating"
                    className="sr-only"
                    checked={minRating === o.value}
                    onChange={() => onMinRating(o.value)}
                  />
                  {o.value > 0 && <Star size={13} className="fill-accent text-accent" />}
                  {o.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 py-3">
          <div>
            <p className="text-sm font-semibold text-card-foreground">Online only</p>
            <p className="text-xs text-muted-foreground">Video or phone sessions</p>
          </div>
          <Toggle checked={onlineOnly} onChange={onOnlineOnly} label="Show online services only" />
        </div>
      </div>
    </aside>
  );
}