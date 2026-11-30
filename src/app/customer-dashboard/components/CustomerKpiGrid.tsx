import React from 'react';
import { CalendarClock, Wallet, Star, CalendarCheck2, MapPin } from 'lucide-react';
import type { Booking } from '@/lib/mockData';
import { hasSlotPassed } from '@/lib/mockData';
import { useStore } from '@/lib/mockStore';

function slotToDate(dateKey: string | undefined, time: string): number {
  if (!dateKey) return Number.MAX_SAFE_INTEGER;
  const dateParts = dateKey.split('-').map(Number);
  const y = dateParts[0] ?? 0;
  const m = dateParts[1] ?? 0;
  const d = dateParts[2] ?? 0;
  const [t = '00:00', ap = 'AM'] = time.split(' ');
  const timeParts = t.split(':').map(Number);
  const h = timeParts[0] ?? 0;
  const min = timeParts[1] ?? 0;
  const hh = (h % 12) + (ap === 'PM' ? 12 : 0);
  return new Date(y, m - 1, d, hh, min).getTime();
}

export default function CustomerKpiGrid({ bookings }: { bookings: Booking[] }) {
  const { providers } = useStore();
  const upcoming = bookings.filter(
    (b) => (b.status === 'Confirmed' || b.status === 'Pending') && !hasSlotPassed(b.dateKey, b.time)
  );
  const pendingCount = upcoming.filter((b) => b.status === 'Pending').length;
  const completed = bookings.filter((b) => b.status === 'Completed');
  const spent = completed.reduce((sum, b) => sum + b.price, 0);
  const toReview = completed.filter((b) => !b.reviewed).length;
  const next = [...upcoming].sort((a, b) => slotToDate(a.dateKey, a.time) - slotToDate(b.dateKey, b.time))[0];
  const nextProvider = next ? providers.find((p) => p.id === next.providerId) : undefined;

  // Bento plan: 4 cards → grid-cols-4 → hero spans 2 cols + 3 regular wraps (2+1+1 = 4 cols, single row)
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground md:col-span-2">
        <div className="blob-accent absolute -right-10 -top-10 h-48 w-48 opacity-30" />
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary-foreground/75">
            <CalendarClock size={14} /> Next appointment
          </p>
          {next ? (
            <>
              <p className="mt-3 text-3xl font-extrabold tabular">{next.date}</p>
              <p className="mt-1 text-base font-semibold">{next.serviceTitle}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-primary-foreground/85">
                <span className="flex items-center gap-1.5">
                  <CalendarCheck2 size={14} /> {next.time} · {next.status}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} /> {nextProvider?.business || next.providerName}
                  {nextProvider?.location ? `, ${nextProvider.location}` : ''}
                </span>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 text-3xl font-extrabold">Nothing booked yet</p>
              <p className="mt-1 text-base font-semibold">Find a service and pick a time that suits you.</p>
            </>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Upcoming</p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">{upcoming.length}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          appointments ·{' '}
          <span className="font-semibold text-warning">{pendingCount} awaiting confirmation</span>
        </p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${Math.round(((upcoming.length - pendingCount) / Math.max(upcoming.length, 1)) * 100)}%` }}
          />
        </div>
      </div>

      <div className={`rounded-2xl border p-5 ${toReview > 0 ? 'border-accent/40 bg-accent/10' : 'border-border bg-card'}`}>
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Star size={13} className="text-accent" /> Reviews waiting
        </p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">{toReview}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Your feedback helps others book with confidence.
        </p>
        <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Wallet size={13} /> Lifetime spend{' '}
          <span className="text-card-foreground tabular">${spent}</span>
        </p>
      </div>
    </div>
  );
}