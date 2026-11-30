'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import Skeleton from '@/components/ui/Skeleton';
import { useProviderBookings } from '@/app/provider-dashboard/components/useProviderBookings';

const EarningsChartInner = dynamic(
  () => import('@/app/provider-dashboard/components/EarningsChartInner'),
  { ssr: false, loading: () => <Skeleton className="h-48 w-full" /> }
);

const FEE = 0.08;

function mondayKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  const y = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  const d = parts[2] ?? 0;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export default function EarningsChart() {
  const { mine } = useProviderBookings();

  const weeks = useMemo(() => {
    const totals = new Map<string, number>();
    mine
      .filter((b) => b.status === 'Completed' && b.dateKey)
      .forEach((b) => {
        const k = mondayKey(b.dateKey as string);
        totals.set(k, (totals.get(k) ?? 0) + b.price * (1 - FEE));
      });
    return Array.from(totals.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([k, v]) => ({ week: k.slice(5).replace('-', '/'), earnings: Math.round(v) }));
  }, [mine]);

  const last = weeks[weeks.length - 1]?.earnings ?? 0;
  const prev = weeks[weeks.length - 2]?.earnings;
  const delta = prev !== undefined ? last - prev : null;

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Weekly earnings</h2>
          <p className="text-xs text-muted-foreground">After BookNest&apos;s 8% fee · completed bookings</p>
        </div>
        {delta !== null && (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold tabular ${
              delta >= 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
            }`}
          >
            {delta >= 0 ? '+' : '-'}${Math.abs(delta)} vs prior week
          </span>
        )}
      </div>
      <div className="mt-4 h-48">
        {weeks.length === 0 ? (
          <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
            Earnings appear here once you complete your first booking.
          </p>
        ) : (
          <EarningsChartInner data={weeks} />
        )}
      </div>
    </section>
  );
}