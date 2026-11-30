'use client';

import React from 'react';
import { Search, ArrowDownUp } from 'lucide-react';
import type { SortKey } from '@/app/service-discovery/components/DiscoveryCatalog';

interface DiscoveryToolbarProps {
  query: string;
  onQuery: (v: string) => void;
  sort: SortKey;
  onSort: (v: SortKey) => void;
  categories: string[];
  category: string;
  onCategory: (v: string) => void;
  resultCount: number;
}

export default function DiscoveryToolbar({
  query,
  onQuery,
  sort,
  onSort,
  categories,
  category,
  onCategory,
  resultCount,
}: DiscoveryToolbarProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search by service, provider or category…"
            aria-label="Search services"
            className="w-full rounded-xl border border-input bg-card py-3 pl-10 pr-4 text-sm text-card-foreground placeholder:text-muted-foreground transition-shadow focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <ArrowDownUp size={15} /> Sort by
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => onSort(e.target.value as SortKey)}
            className="rounded-xl border border-input bg-card px-3.5 py-3 text-sm font-medium text-card-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="rating">Highest rated</option>
            <option value="reviews">Most reviewed</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {categories.map((c) => (
          <button
            key={`chip-${c}`}
            onClick={() => onCategory(c)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all duration-150 active:scale-95 ${
              category === c
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-input bg-card text-card-foreground hover:border-primary/50'
            }`}
          >
            {c}
          </button>
        ))}
        <span className="ml-auto text-sm font-medium text-muted-foreground tabular">
          {resultCount} {resultCount === 1 ? 'service' : 'services'} found
        </span>
      </div>
    </div>
  );
}