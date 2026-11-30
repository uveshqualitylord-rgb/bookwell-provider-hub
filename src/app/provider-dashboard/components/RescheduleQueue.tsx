'use client';

import React from 'react';
import { CalendarClock, Check, X, ArrowRight } from 'lucide-react';
import type { RescheduleRequest } from '@/lib/mockData';

interface RescheduleQueueProps {
  requests: RescheduleRequest[];
  busyId: string | null;
  onDecide: (id: string, approve: boolean) => void;
}

export default function RescheduleQueue({ requests, busyId, onDecide }: RescheduleQueueProps) {
  if (requests.length === 0) return null;
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Reschedule requests</h2>
          <p className="text-xs text-muted-foreground">Customers asking to move a booking to another time. Each booking can move only once.</p>
        </div>
        <span className="rounded-full bg-warning/10 px-2.5 py-1 text-xs font-bold text-warning tabular">
          {requests.length} pending
        </span>
      </div>
      <ul className="space-y-3 p-4">
        {requests.map((r) => (
          <li key={r.id} className="rounded-xl border border-border bg-background p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{r.customerName}</p>
                <p className="truncate text-xs text-muted-foreground">{r.serviceTitle} · {r.bookingCode}</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-warning/10 px-2.5 py-1 text-[11px] font-bold text-warning">
                <CalendarClock size={12} /> Awaiting approval
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm tabular">
              <span className="rounded-lg bg-muted px-2.5 py-1 text-muted-foreground line-through">{r.oldDate} · {r.oldTime}</span>
              <ArrowRight size={14} className="text-muted-foreground" />
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 font-bold text-primary">{r.newDate} · {r.newTime}</span>
            </div>
            {r.reason && <p className="mt-3 rounded-lg bg-muted/70 px-3 py-2 text-xs text-foreground">{r.reason}</p>}
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm font-extrabold text-foreground tabular">${r.price} <span className="text-xs font-medium text-muted-foreground">· price unchanged</span></p>
              <div className="flex gap-2">
                <button
                  onClick={() => onDecide(r.id, false)}
                  disabled={busyId === r.id}
                  className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-bold text-destructive transition-all duration-150 hover:bg-destructive/10 active:scale-95 disabled:opacity-50"
                >
                  <X size={14} /> Decline
                </button>
                <button
                  onClick={() => onDecide(r.id, true)}
                  disabled={busyId === r.id}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:opacity-50"
                >
                  <Check size={14} /> Approve
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
