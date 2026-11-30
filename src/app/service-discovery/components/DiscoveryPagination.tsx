'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface DiscoveryPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
}

export default function DiscoveryPagination({
  page,
  totalPages,
  total,
  pageSize,
  onPage,
}: DiscoveryPaginationProps) {
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-border pt-5 sm:flex-row">
      <p className="text-sm text-muted-foreground tabular">
        Showing <span className="font-bold text-foreground">{start}–{end}</span> of{' '}
        <span className="font-bold text-foreground">{total}</span> services
      </p>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPage(Math.max(1, page - 1))}
          disabled={page === 1}
          aria-label="Previous page"
          className="rounded-lg border border-input bg-card p-2 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((p) => (
          <button
            key={`page-${p}`}
            onClick={() => onPage(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`h-9 w-9 rounded-lg text-sm font-semibold transition-all duration-150 active:scale-95 tabular ${
              p === page
                ? 'bg-primary text-primary-foreground'
                : 'border border-input bg-card text-card-foreground hover:bg-muted'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onPage(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          aria-label="Next page"
          className="rounded-lg border border-input bg-card p-2 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}