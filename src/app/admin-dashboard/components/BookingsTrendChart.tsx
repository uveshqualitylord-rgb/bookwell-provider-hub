'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Skeleton from '@/components/ui/Skeleton';
import { useStore } from '@/lib/mockStore';

const BookingsTrendChartInner = dynamic(
  () => import('@/app/admin-dashboard/components/BookingsTrendChartInner'),
  { ssr: false, loading: () => <Skeleton className="h-72 w-full" /> }
);

export default function BookingsTrendChart() {
  const { dailyBookings } = useStore();
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Daily bookings</h2>
          <p className="text-xs text-muted-foreground">Last 16 days · appointments vs cancelled</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Booked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive" /> Cancelled
          </span>
        </div>
      </div>
      <div className="mt-4 h-72">
        {dailyBookings?.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No booking activity yet.</p>
        ) : (
          <BookingsTrendChartInner data={dailyBookings} />
        )}
      </div>
    </section>
  );
}