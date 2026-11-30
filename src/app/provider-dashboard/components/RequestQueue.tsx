'use client';

import React from 'react';
import Link from 'next/link';
import { Inbox, Check, X, MessageSquareText, AlarmClock } from 'lucide-react';
import type { Booking } from '@/lib/mockData';
import EmptyState from '@/components/ui/EmptyState';
import PaymentBadge from '@/components/ui/PaymentBadge';
import Skeleton from '@/components/ui/Skeleton';

interface RequestQueueProps {
  requests: Booking[];
  loading: boolean;
  leavingId: string | null;
  onDecide: (id: string, decision: 'accept' | 'reject') => void;
}

export default function RequestQueue({ requests, loading, leavingId, onDecide }: RequestQueueProps) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Booking requests</h2>
          <p className="text-xs text-muted-foreground">Respond before the timer runs out or the slot reopens</p>
        </div>
        <span className="rounded-full bg-warning/10 px-2.5 py-1 text-xs font-bold text-warning tabular">
          {requests.length} pending
        </span>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={`rq-${i + 1}`} className="h-36" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <EmptyState
            icon={<Inbox size={26} />}
            title="No pending requests"
            description="New booking requests from customers land here. You will get an email and push alert as soon as one arrives."
          />
        ) : (
          <ul className="space-y-3">
            {requests.map((r) => (
              <li
                key={r.id}
                className={`overflow-hidden rounded-xl border border-border bg-background p-4 transition-all duration-300 ${
                  leavingId === r.id ? 'max-h-0 scale-95 p-0 opacity-0' : 'max-h-96 opacity-100'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/bookings/${r.id}?as=provider`} className="block truncate text-sm font-bold text-foreground hover:text-primary hover:underline">{r.customerName}</Link>
                    <p className="truncate text-xs text-muted-foreground">{r.customerEmail}</p>
                  </div>
                  <span className="flex items-center gap-1 rounded-full bg-warning/10 px-2.5 py-1 text-[11px] font-bold text-warning tabular">
                    <AlarmClock size={12} /> Awaiting response
                  </span>
                </div>

                <div className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  <p className="font-semibold text-foreground">{r.serviceTitle}</p>
                  <p className="text-muted-foreground tabular">
                    {r.date} · {r.time} · {r.durationMin} min
                  </p>
                </div>

                {r.note && (
                  <p className="mt-3 flex gap-2 rounded-lg bg-muted/70 px-3 py-2 text-xs text-foreground">
                    <MessageSquareText size={14} className="mt-0.5 shrink-0 text-primary" />
                    <span>{r.note}</span>
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-foreground tabular">
                    ${r.price}
                    <PaymentBadge status={r.payment} />
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onDecide(r.id, 'reject')}
                      className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-bold text-destructive transition-all duration-150 hover:bg-destructive/10 active:scale-95"
                    >
                      <X size={14} /> Decline
                    </button>
                    <button
                      onClick={() => onDecide(r.id, 'accept')}
                      className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
                    >
                      <Check size={14} /> Accept
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}