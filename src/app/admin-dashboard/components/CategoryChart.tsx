'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Skeleton from '@/components/ui/Skeleton';
import { useStore } from '@/lib/mockStore';

const CategoryChartInner = dynamic(
  () => import('@/app/admin-dashboard/components/CategoryChartInner'),
  { ssr: false, loading: () => <Skeleton className="h-72 w-full" /> }
);

export default function CategoryChart() {
  const { categoryVolume } = useStore();
  const total = categoryVolume?.reduce((s, c) => s + c?.bookings, 0);
  const thinnest = [...categoryVolume]?.sort((a, b) => a?.bookings - b?.bookings)?.[0];

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 className="text-base font-bold text-card-foreground">Bookings by category</h2>
        <p className="text-xs text-muted-foreground">All time · {total?.toLocaleString('en-US')} total</p>
      </div>
      <div className="mt-4 h-72">
        {categoryVolume?.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No bookings yet.</p>
        ) : (
          <CategoryChartInner data={categoryVolume} />
        )}
      </div>
      {thinnest && total > 0 && (
        <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          {thinnest?.category} is the thinnest category ({Math.round((thinnest?.bookings / total) * 100)}%) — consider a provider recruitment push.
        </p>
      )}
    </section>
  );
}