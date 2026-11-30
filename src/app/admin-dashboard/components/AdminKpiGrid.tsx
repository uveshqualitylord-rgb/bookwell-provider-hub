import React from 'react';
import { DollarSign, CalendarCheck, Ban, ShieldAlert, Users, Briefcase } from 'lucide-react';
import { useStore } from '@/lib/mockStore';
import { toDateKey } from '@/lib/mockData';

export default function AdminKpiGrid({ pendingProviders }: { pendingProviders: number }) {
  const { bookings, users, providers } = useStore();

  const todayKey = toDateKey(new Date());
  const valid = bookings.filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected');
  const gmv = valid.reduce((s, b) => s + b.price, 0);
  const fees = Math.round(gmv * 0.08);
  const avg = valid.length > 0 ? gmv / valid.length : 0;
  const refunds = bookings.filter((b) => b.payment === 'Refunded').reduce((s, b) => s + b.price, 0);
  const today = bookings.filter((b) => b.dateKey === todayKey).length;
  const cancelled = bookings.filter((b) => b.status === 'Cancelled' || b.status === 'Rejected').length;
  const cancelRate = bookings.length > 0 ? (cancelled / bookings.length) * 100 : 0;
  const activeUsers = users.filter((u) => u.status === 'Active').length;
  const liveProviders = users.filter((u) => u.role === 'provider' && u.status === 'Active').length || providers.length;
  const decided = bookings.filter((b) => b.status !== 'Pending');
  const accepted = decided.filter((b) => b.status !== 'Rejected' && b.status !== 'Cancelled').length;
  const acceptance = decided.length > 0 ? Math.round((accepted / decided.length) * 100) : 100;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground xl:col-span-2">
        <div className="blob-accent absolute -right-12 -top-12 h-52 w-52 opacity-30" />
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary-foreground/75">
            <DollarSign size={14} /> Gross merchandise value · all bookings
          </p>
          <p className="mt-3 text-5xl font-extrabold tabular">${Math.round(gmv).toLocaleString('en-US')}</p>
          <p className="mt-2 text-sm font-semibold text-primary-foreground/90 tabular">
            {valid.length} active or completed bookings
          </p>
          <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-primary-foreground/20 pt-4">
            <div>
              <dt className="text-xs text-primary-foreground/70">Platform fees</dt>
              <dd className="text-lg font-extrabold tabular">${fees.toLocaleString('en-US')}</dd>
            </div>
            <div>
              <dt className="text-xs text-primary-foreground/70">Avg. booking</dt>
              <dd className="text-lg font-extrabold tabular">${avg.toFixed(2)}</dd>
            </div>
            <div>
              <dt className="text-xs text-primary-foreground/70">Refunds</dt>
              <dd className="text-lg font-extrabold tabular">${refunds.toLocaleString('en-US')}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <CalendarCheck size={14} /> Appointments today
        </p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">{today}</p>
        <p className="mt-2 text-xs text-muted-foreground">{bookings.length} bookings on the platform in total.</p>
      </div>

      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Ban size={14} className="text-destructive" /> Cancellation rate
        </p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">{cancelRate.toFixed(1)}%</p>
        <p className={`mt-1 text-sm font-semibold tabular ${cancelRate > 8 ? 'text-destructive' : 'text-success'}`}>
          {cancelRate > 8 ? 'Above the 8% target' : 'Within the 8% target'}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{cancelled} cancelled or rejected.</p>
      </div>

      <div
        className={`rounded-2xl border p-5 ${
          pendingProviders > 0 ? 'border-warning/40 bg-warning/10' : 'border-border bg-card'
        }`}
      >
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <ShieldAlert size={14} className={pendingProviders > 0 ? 'text-warning' : ''} /> Awaiting approval
        </p>
        <p className="mt-3 text-4xl font-extrabold text-card-foreground tabular">{pendingProviders}</p>
        <p className="mt-1 text-sm font-semibold text-warning">
          {pendingProviders > 0 ? 'Applications need review' : 'Queue is clear'}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 md:col-span-2">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Users size={14} /> Active users
            </p>
            <p className="mt-2 text-3xl font-extrabold text-card-foreground tabular">{activeUsers}</p>
            <p className="mt-0.5 text-xs font-semibold text-muted-foreground tabular">{users.length} registered</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Briefcase size={14} /> Live providers
            </p>
            <p className="mt-2 text-3xl font-extrabold text-card-foreground tabular">{liveProviders}</p>
            <p className="mt-0.5 text-xs font-semibold text-muted-foreground tabular">{providers.length} profiles</p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Provider acceptance</p>
            <p className="mt-2 text-3xl font-extrabold text-card-foreground tabular">{acceptance}%</p>
            <p className="mt-0.5 text-xs font-semibold text-muted-foreground tabular">of decided requests</p>
          </div>
        </div>
      </div>
    </div>
  );
}