'use client';

import React, { useMemo, useState } from 'react';
import { CalendarX2, CalendarClock, History } from 'lucide-react';
import type { Booking } from '@/lib/mockData';
import BookingRow from '@/app/customer-dashboard/components/BookingRow';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import Link from 'next/link';

type TabKey = 'upcoming' | 'past' | 'cancelled';

function hasSlotPassed(dateKey: string, time: string): boolean {
  try {
    const timeMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((time || '').trim());
    const [y, m, d] = (dateKey || '').split('-').map(Number);
    if (!y || !m || !d) return false;
    let hours = 23;
    let minutes = 59;
    const hourCapture = timeMatch?.[1];
    const minuteCapture = timeMatch?.[2];
    if (hourCapture && minuteCapture) {
      hours = Number(hourCapture);
      minutes = Number(minuteCapture);
      const meridiem = timeMatch[3]?.toUpperCase();
      if (meridiem === 'PM' && hours < 12) hours += 12;
      if (meridiem === 'AM' && hours === 12) hours = 0;
    }
    const slot = new Date(y, m - 1, d, hours, minutes);
    return slot.getTime() < Date.now();
  } catch {
    return false;
  }
}

interface BookingsTabsProps {
  bookings: Booking[];
  loading: boolean;
  removingId: string | null;
  onCancel: (b: Booking) => void;
  onReview: (b: Booking) => void;
  onReschedule?: (b: Booking) => void;
}

export default function BookingsTabs({
  bookings,
  loading,
  removingId,
  onCancel,
  onReview,
  onReschedule,
}: BookingsTabsProps) {
  const [tab, setTab] = useState<TabKey>('upcoming');

  const groups = useMemo(() => {
    const isOverdue = (b: Booking) =>
      (b.status === 'Confirmed' || b.status === 'Pending') && hasSlotPassed(b.dateKey ?? '', b.time);
    return {
      upcoming: bookings.filter(
        (b) => (b.status === 'Confirmed' || b.status === 'Pending' || b.status === 'In Progress') && !isOverdue(b)
      ),
      past: bookings.filter((b) => b.status === 'Completed' || b.status === 'No-show' || isOverdue(b)),
      cancelled: bookings.filter((b) => b.status === 'Cancelled' || b.status === 'Rejected'),
    };
  }, [bookings]);

  const tabs: { id: TabKey; label: string }[] = [
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'past', label: 'Past' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  const list = groups[tab];

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 pt-4">
        <h2 className="pb-3 text-base font-bold text-card-foreground">My bookings</h2>
        <div className="flex gap-1" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`relative px-3.5 pb-3 text-sm font-semibold transition-colors ${
                tab === t.id ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.label}
              <span
                className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular ${
                  tab === t.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                }`}
              >
                {groups[t.id].length}
              </span>
              {tab === t.id && (
                <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={`bsk-${i + 1}`} className="h-28" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div>
            {tab === 'upcoming' && (
              <EmptyState
                icon={<CalendarClock size={26} />}
                title="No upcoming appointments"
                description="Browse massage, tutoring, cleaning and more — open slots are updated live."
                actionLabel="Discover services"
                onAction={() => {
                  window.location.href = '/service-discovery';
                }}
              />
            )}
            {tab === 'past' && (
              <EmptyState
                icon={<History size={26} />}
                title="No completed appointments yet"
                description="Once a provider marks a session as completed, it appears here so you can rebook or leave a review."
              />
            )}
            {tab === 'cancelled' && (
              <EmptyState
                icon={<CalendarX2 size={26} />}
                title="Nothing cancelled"
                description="Cancelled and rejected bookings show up here along with refund status."
              />
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((b) => (
              <BookingRow
                key={b.id}
                booking={b}
                removing={removingId === b.id}
                onCancel={onCancel}
                onReview={onReview}
                {...(onReschedule ? { onReschedule } : {})}
              />
            ))}
          </ul>
        )}

        {!loading && tab === 'past' && list.length > 0 && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Want to book the same provider again?{' '}
            <Link href="/service-details" className="font-semibold text-primary hover:underline">
              Rebook from service page
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}