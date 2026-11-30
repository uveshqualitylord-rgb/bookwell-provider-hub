'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toDateKey } from '@/lib/mockData';
import { useProviderBookings, toMin } from '@/app/provider-dashboard/components/useProviderBookings';

interface CalEvent {
  id: string;
  day: number; // 0 = Mon
  start: number; // hour in 24h with decimals
  length: number; // hours
  title: string;
  kind: 'confirmed' | 'pending' | 'blocked';
}

const hours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const kindStyle: Record<CalEvent['kind'], string> = {
  confirmed: 'border-primary/40 bg-primary/15 text-primary',
  pending: 'border-warning/50 bg-warning/15 text-warning border-dashed',
  blocked: 'border-border bg-muted text-muted-foreground',
};

const ROW = 52;

function mondayOf(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (out.getDay() + 6) % 7; // Mon = 0
  out.setDate(out.getDate() - dow);
  return out;
}

export default function WeekCalendar() {
  const [week, setWeek] = useState(0);
  const { mine } = useProviderBookings();
  const [todayKey, setTodayKey] = useState('');

  React.useEffect(() => {
    setTodayKey(toDateKey(new Date()));
  }, []);

  const days = useMemo(() => {
    const base = mondayOf(new Date());
    base.setDate(base.getDate() + week * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      return { id: `wd-${i}`, label: WEEKDAY_LABELS[i], date: d.getDate(), month: d.getMonth(), key: toDateKey(d) };
    });
  }, [week]);

  const events: CalEvent[] = useMemo(() => {
    const out: CalEvent[] = [];
    mine
      .filter((b) => b.status === 'Confirmed' || b.status === 'Pending' || b.status === 'In Progress' || b.status === 'Completed')
      .forEach((b) => {
        const di = days.findIndex((d) => d.key === b.dateKey);
        if (di < 0) return;
        out.push({
          id: b.id,
          day: di,
          start: toMin(b.time) / 60,
          length: Math.max(b.durationMin / 60, 0.5),
          title: b.status === 'Pending' ? `${b.customerName}?` : b.customerName,
          kind: b.status === 'Pending' ? 'pending' : 'confirmed',
        });
      });
    return out;
  }, [mine, days]);

  const first = days[0];
  const last = days[6];
  const weekLabel = first && last
    ? `${MONTHS[first.month]} ${first.date} – ${MONTHS[last.month]} ${last.date} · dashed = awaiting your response`
    : 'Loading week…';

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Week view</h2>
          <p className="text-xs text-muted-foreground">
            {weekLabel}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setWeek((w) => w - 1)}
            aria-label="Previous week"
            className="rounded-lg border border-input p-2 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setWeek(0)}
            className="rounded-lg border border-input px-3 py-2 text-xs font-bold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
          >
            This week
          </button>
          <button
            onClick={() => setWeek((w) => w + 1)}
            aria-label="Next week"
            className="rounded-lg border border-input p-2 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-thin">
        <div className="min-w-[760px] p-4">
          <div className="grid grid-cols-[56px_repeat(7,1fr)] gap-x-1.5">
            <div />
            {days.map((d) => (
              <div
                key={d.id}
                className={`rounded-lg py-2 text-center ${
                  d.key === todayKey ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                }`}
              >
                <p className="text-[11px] font-bold uppercase">{d.label}</p>
                <p className="text-sm font-extrabold tabular">{d.date}</p>
              </div>
            ))}
          </div>

          <div className="relative mt-2 grid grid-cols-[56px_repeat(7,1fr)] gap-x-1.5">
            <div>
              {hours.map((h) => (
                <div
                  key={`h-${h}`}
                  className="pr-2 text-right text-[11px] font-semibold text-muted-foreground tabular"
                  style={{ height: ROW }}
                >
                  {h > 12 ? h - 12 : h}
                  {h >= 12 ? ' PM' : ' AM'}
                </div>
              ))}
            </div>
            {days.map((d, di) => (
              <div key={`col-${d.id}`} className="relative border-l border-border">
                {hours.map((h) => (
                  <div key={`cell-${d.id}-${h}`} className="border-t border-border" style={{ height: ROW }} />
                ))}
                {events
                  .filter((e) => e.day === di)
                  .map((e) => (
                    <div
                      key={e.id}
                      className={`absolute inset-x-0.5 overflow-hidden rounded-md border px-1.5 py-1 text-[11px] font-bold leading-tight transition-transform duration-150 hover:z-10 hover:scale-[1.02] ${kindStyle[e.kind]}`}
                      style={{ top: Math.max(e.start - 9, 0) * ROW + 1, height: e.length * ROW - 3 }}
                      title={`${e.title} · ${e.kind}`}
                    >
                      <p className="truncate">{e.title}</p>
                    </div>
                  ))}
              </div>
            ))}
          </div>

          {events.length === 0 && (
            <p className="mt-4 rounded-lg bg-muted/60 px-3 py-6 text-center text-sm text-muted-foreground">
              No appointments booked for this week yet — your published availability is open to customers.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}