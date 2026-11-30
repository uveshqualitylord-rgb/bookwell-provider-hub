import React from 'react';
import { CalendarCheck, Inbox, Gauge, DollarSign, Star, AlarmClock } from 'lucide-react';
import type { Booking } from '@/lib/mockData';
import { useStore } from '@/lib/mockStore';

interface ProviderKpiGridProps {
  pending: number;
  today: Booking[];
  all?: Booking[];
}

export default function ProviderKpiGrid({ pending, today, all = [] }: ProviderKpiGridProps) {
  const { providers, myProvider } = useStore();
  const me = providers.find((p) => p.uuid === myProvider?.uuid);

  const done = today.filter((b) => b.status === 'Completed').length;
  const remaining = today.filter((b) => b.status === 'Confirmed' || b.status === 'In Progress').length;
  const todayRevenue = today
    .filter((b) => b.status === 'Completed' || b.status === 'In Progress')
    .reduce((s, b) => s + b.price, 0);

  const decided = all.filter((b) => b.status !== 'Pending');
  const accepted = decided.filter((b) => b.status !== 'Rejected' && b.status !== 'Cancelled').length;
  const acceptance = decided.length > 0 ? Math.round((accepted / decided.length) * 100) : 100;
  const finished = all.filter((b) => b.status === 'Completed' || b.status === 'No-show');
  const noShow = finished.length > 0 ? (finished.filter((b) => b.status === 'No-show').length / finished.length) * 100 : 0;
  const completedAll = all.filter((b) => b.status === 'Completed');
  const earnings = completedAll.reduce((s, b) => s + b.price, 0);
  const upcomingCount = all.filter((b) => b.status === 'Confirmed').length;
  const completedCount = completedAll.length;
  const utilization = Math.min(100, Math.round(((upcomingCount + completedCount) / Math.max(all.length, 1)) * 100));

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground xl:col-span-2">
        <div className="blob-accent absolute -right-12 -top-12 h-52 w-52 opacity-30" />
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary-foreground/75">
            <CalendarCheck size={14} /> Today&apos;s schedule
          </p>
          <div className="mt-3 flex items-end gap-3">
            <p className="text-5xl font-extrabold tabular">{today.length}</p>
            <p className="pb-1.5 text-sm font-semibold text-primary-foreground/85">appointments</p>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-primary-foreground/20">
            <div
              className="h-full rounded-full bg-accent transition-all duration-700"
              style={{ width: `${today.length > 0 ? Math.round((done / today.length) * 100) : 0}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-primary-foreground/85 tabular">
            {done} done · {remaining} remaining · ${todayRevenue} earned so far
          </p>
        </div>
      </div>

      <div
        className={`rounded-2xl border p-5 ${
          pending > 0 ? 'border-warning/40 bg-warning/10' : 'border-border bg-card'
        }`}
      >
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Inbox size={14} className={pending > 0 ? 'text-warning' : ''} /> Pending requests
        </p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">{pending}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-warning">
          <AlarmClock size={14} />
          {pending > 0 ? 'Respond soon to keep your acceptance rate high' : 'Inbox zero — nice work'}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Gauge size={14} /> Booking utilization
        </p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">{utilization}%</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {upcomingCount} confirmed upcoming · {completedCount} completed
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <DollarSign size={14} /> Total earnings
        </p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">${earnings.toLocaleString('en-US')}</p>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">From {completedCount} completed bookings</p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 md:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Star size={14} className="text-accent" /> Rating &amp; reliability
            </p>
            <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">
              {(me?.rating ?? 0).toFixed(1)} <span className="text-base font-semibold text-muted-foreground">/ 5</span>
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-6 text-center">
            <div>
              <dt className="text-xs text-muted-foreground">Acceptance</dt>
              <dd className="mt-1 text-xl font-extrabold text-card-foreground tabular">{acceptance}%</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">No-shows</dt>
              <dd className="mt-1 text-xl font-extrabold text-destructive tabular">{noShow.toFixed(1)}%</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}