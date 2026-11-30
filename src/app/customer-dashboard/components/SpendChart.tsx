'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import Skeleton from '@/components/ui/Skeleton';
import { useStore } from '@/lib/mockStore';
import { useAuth } from '@/contexts/AuthContext';

const SpendChartInner = dynamic(
  () => import('@/app/customer-dashboard/components/SpendChartInner'),
  { ssr: false, loading: () => <Skeleton className="h-52 w-full" /> }
);

export default function SpendChart() {
  const { bookings, services } = useStore();
  const { user } = useAuth();

  const data = useMemo(() => {
    const byService = new Map(services.map((s) => [s.id, s.category]));
    const totals = new Map<string, number>();
    bookings
      .filter((b) => b.status === 'Completed' && (!user?.email || b.customerEmail === user.email))
      .forEach((b) => {
        const cat = byService.get(b.serviceId) ?? 'Other';
        totals.set(cat, (totals.get(cat) ?? 0) + b.price);
      });
    return Array.from(totals.entries())
      .map(([category, amount], i) => ({ id: `sp-${i + 1}`, category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [bookings, services, user?.email]);

  const total = data.reduce((sum, d) => sum + d.amount, 0);
  const top = data[0];

  return (
    <section className="h-fit rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Spend by category</h2>
          <p className="text-xs text-muted-foreground">Completed bookings</p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground tabular">
          ${total}
        </span>
      </div>
      <div className="mt-4 h-52">
        {data.length === 0 ? (
          <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
            Your spending breakdown appears after your first completed booking.
          </p>
        ) : (
          <SpendChartInner data={data} />
        )}
      </div>
      {top && total > 0 && (
        <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          {top.category} is {Math.round((top.amount / total) * 100)}% of your spend.
        </p>
      )}
    </section>
  );
}