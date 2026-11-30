'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarX2 } from 'lucide-react';
import type { Booking, BookingStatus } from '@/lib/mockData';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import PaymentBadge from '@/components/ui/PaymentBadge';
import StatusMenu from '@/app/provider-dashboard/components/StatusMenu';
import Skeleton from '@/components/ui/Skeleton';

interface TodayScheduleProps {
  items: Booking[];
  loading: boolean;
  onStatusChange: (id: string, status: BookingStatus) => void;
}

export default function TodaySchedule({ items, loading, onStatusChange }: TodayScheduleProps) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Today&apos;s appointments</h2>
          <p className="text-xs text-muted-foreground">Click a status to update it without leaving the row</p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground tabular">
          {items.length} total
        </span>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={`ts-${i + 1}`} className="h-16" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<CalendarX2 size={26} />}
            title="No appointments today"
            description="Confirmed bookings for today appear here in time order so you can run your day at a glance."
          />
        ) : (
          <ol className="relative space-y-2.5 before:absolute before:bottom-3 before:left-[52px] before:top-3 before:w-px before:bg-border">
            {items.map((b) => (
              <li
                key={b.id}
                className="relative flex items-center gap-3 rounded-xl border border-transparent px-2 py-2.5 transition-colors hover:border-border hover:bg-muted/50"
              >
                <span className="w-[44px] shrink-0 text-right text-xs font-bold text-muted-foreground tabular">
                  {b.time.replace(' ', '\u00A0')}
                </span>
                <span
                  className={`relative z-10 h-3 w-3 shrink-0 rounded-full border-2 border-card ${
                    b.status === 'Completed'
                      ? 'bg-success'
                      : b.status === 'In Progress' ?'animate-pulse bg-primary' :'bg-input'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <Link href={`/bookings/${b.id}?as=provider`} className="block truncate text-sm font-bold text-card-foreground hover:text-primary hover:underline">{b.customerName}</Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {b.serviceTitle} · {b.durationMin} min
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="hidden text-sm font-bold text-card-foreground tabular sm:block">${b.price}</span>
                  <PaymentBadge status={b.payment} className="hidden sm:inline-flex" />
                  <StatusMenu current={b.status} onChange={(s) => onStatusChange(b.id, s)}>
                    <Badge status={b.status} />
                  </StatusMenu>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}