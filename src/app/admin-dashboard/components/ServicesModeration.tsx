'use client';

import React, { useMemo, useState } from 'react';
import { EyeOff, Eye, Flag, Search, Plus, CheckCircle2 } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import StarRating from '@/components/ui/StarRating';
import {
  useStore,
  moderateServiceInStore,
  dismissReportInStore,
  saveCategoryInStore,
} from '@/lib/mockStore';
import { useToast } from '@/components/ui/Toast';
import Skeleton from '@/components/ui/Skeleton';

type ModerationState = 'Live' | 'Hidden' | 'Flagged';

const stateStyles: Record<ModerationState, string> = {
  Live: 'bg-success/10 text-success',
  Hidden: 'bg-muted text-muted-foreground',
  Flagged: 'bg-warning/10 text-warning',
};

export default function ServicesModeration() {
  const toast = useToast();
  const { services, reports, categories, ready } = useStore();
  const [query, setQuery] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  const openReports = useMemo(() => reports.filter((r) => r.status === 'Open'), [reports]);
  const reportsByService = useMemo(() => {
    const map = new Map<string, string[]>();
    openReports
      .filter((r) => r.targetType === 'service')
      .forEach((r) => {
        const arr = map.get(r.targetId) ?? [];
        arr.push(r.reason);
        map.set(r.targetId, arr);
      });
    return map;
  }, [openReports]);

  const list = services.filter(
    (s) =>
      query.trim() === '' ||
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.providerName.toLowerCase().includes(query.toLowerCase())
  );

  const flaggedCount = services.filter((s) => s.moderation === 'Flagged').length;

  const setState = async (id: string, title: string, next: ModerationState) => {
    const res = await moderateServiceInStore(id, next);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not update this service');
      return;
    }
    if (next === 'Hidden') toast.push('info', `“${title}” hidden from search`);
    if (next === 'Live') toast.push('success', `“${title}” is live again`);
    if (next === 'Flagged') toast.push('info', `“${title}” flagged for review`);
  };

  const resolveReport = async (reportId: string, status: 'Resolved' | 'Dismissed') => {
    const res = await dismissReportInStore(reportId, status);
    if (res.ok) toast.push('success', status === 'Resolved' ? 'Report resolved' : 'Report dismissed');
    else toast.push('error', res.reason ?? 'Could not update the report');
  };

  const addCategory = async () => {
    const name = newCategory.trim();
    if (name.length < 3) {
      toast.push('error', 'Category name must be at least 3 characters');
      return;
    }
    setAddingCategory(true);
    const res = await saveCategoryInStore(name);
    setAddingCategory(false);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not add the category');
      return;
    }
    setNewCategory('');
    toast.push('success', `Category “${name}” added`);
  };

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Service moderation</h2>
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-warning tabular">{flaggedCount} flagged</span> ·{' '}
            <span className="tabular">{openReports.length} open reports</span> · hide or restore listings
          </p>
        </div>
        <div className="relative w-full sm:w-56">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter services…"
            aria-label="Filter services"
            className="w-full rounded-lg border border-input bg-card py-2 pl-9 pr-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
        <span className="text-xs font-semibold text-muted-foreground">Categories:</span>
        {categories.map((c) => (
          <span key={c} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
            {c}
          </span>
        ))}
        <div className="ml-auto flex items-center gap-1.5">
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New category"
            aria-label="New category name"
            className="w-36 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={addCategory}
            disabled={addingCategory}
            className="flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:opacity-60"
          >
            <Plus size={13} /> Add
          </button>
        </div>
      </div>

      {openReports.length > 0 && (
        <ul className="divide-y divide-border border-b border-border bg-warning/5">
          {openReports.map((r) => {
            const svc = services.find((s) => s.uuid === r.targetId);
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5">
                <Flag size={13} className="shrink-0 text-warning" />
                <p className="min-w-0 flex-1 truncate text-xs text-card-foreground">
                  <span className="font-bold">{svc?.title ?? `${r.targetType} ${r.targetId.slice(0, 8)}`}</span> — {r.reason || 'No reason given'}
                </p>
                <button
                  onClick={() => resolveReport(r.id, 'Resolved')}
                  className="flex items-center gap-1 rounded-lg border border-input px-2.5 py-1 text-xs font-bold text-success transition-all hover:bg-success/10 active:scale-95"
                >
                  <CheckCircle2 size={12} /> Resolve
                </button>
                <button
                  onClick={() => resolveReport(r.id, 'Dismissed')}
                  className="rounded-lg border border-input px-2.5 py-1 text-xs font-bold text-muted-foreground transition-all hover:bg-muted active:scale-95"
                >
                  Dismiss
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ul className="max-h-[460px] divide-y divide-border overflow-y-auto scrollbar-thin">
        {!ready && (
          <li className="p-5">
            <Skeleton className="h-16" />
          </li>
        )}
        {ready && list.length === 0 && (
          <li className="px-5 py-10 text-center text-sm text-muted-foreground">
            No services match “{query}”.
          </li>
        )}
        {list.map((s) => {
          const state = (s.moderation ?? 'Live') as ModerationState;
          const reasons = reportsByService.get(s.uuid ?? '') ?? [];
          const reasonText = reasons.length > 0 ? `${reasons.length} report${reasons.length > 1 ? 's' : ''}: ${reasons[0]}` : s.flagReason;
          return (
            <li key={s.id} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
              <AppImage
                src={s.image}
                alt={s.alt}
                width={56}
                height={42}
                className="h-[42px] w-14 shrink-0 rounded-md object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-card-foreground">{s.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {s.providerName} · {s.category} · <span className="tabular">${s.price}</span>
                </p>
                {state === 'Flagged' && reasonText && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-warning">
                    <Flag size={11} /> {reasonText}
                  </p>
                )}
              </div>
              <div className="hidden items-center gap-1.5 sm:flex">
                <StarRating value={s.rating} size={12} />
                <span className="text-xs font-bold text-card-foreground tabular">{s.rating}</span>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stateStyles[state]}`}>{state}</span>
              <div className="flex items-center gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
                {state !== 'Hidden' ? (
                  <button
                    onClick={() => setState(s.id, s.title, 'Hidden')}
                    aria-label={`Hide ${s.title}`}
                    title="Hide from search — bookings already made stay valid"
                    className="rounded-lg border border-input p-2 text-foreground transition-all duration-150 hover:bg-muted active:scale-95"
                  >
                    <EyeOff size={14} />
                  </button>
                ) : (
                  <button
                    onClick={() => setState(s.id, s.title, 'Live')}
                    aria-label={`Restore ${s.title}`}
                    title="Make this service bookable again"
                    className="rounded-lg border border-input p-2 text-success transition-all duration-150 hover:bg-success/10 active:scale-95"
                  >
                    <Eye size={14} />
                  </button>
                )}
                {state !== 'Flagged' && (
                  <button
                    onClick={() => setState(s.id, s.title, 'Flagged')}
                    aria-label={`Flag ${s.title}`}
                    title="Flag for trust & safety review"
                    className="rounded-lg border border-input p-2 text-warning transition-all duration-150 hover:bg-warning/10 active:scale-95"
                  >
                    <Flag size={14} />
                  </button>
                )}
                {state === 'Flagged' && (
                  <button
                    onClick={() => setState(s.id, s.title, 'Live')}
                    aria-label={`Clear flag on ${s.title}`}
                    title="Clear the flag and resolve open reports"
                    className="rounded-lg border border-input p-2 text-success transition-all duration-150 hover:bg-success/10 active:scale-95"
                  >
                    <CheckCircle2 size={14} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}