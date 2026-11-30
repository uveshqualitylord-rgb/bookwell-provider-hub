'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ListChecks, ChevronLeft, ChevronRight, Download, ShieldAlert, Info, AlertTriangle } from 'lucide-react';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useStore, AuditEntry } from '@/lib/mockStore';
import { useToast } from '@/components/ui/Toast';

const categoryFilters: ('All' | AuditEntry['category'])[] = ['All', 'User', 'Provider', 'Booking', 'Service', 'Security', 'Settings'];
const severityFilters: ('All' | AuditEntry['severity'])[] = ['All', 'info', 'warning', 'critical'];

const severityStyle: Record<AuditEntry['severity'], string> = {
  info: 'bg-info/10 text-info',
  warning: 'bg-warning/10 text-warning',
  critical: 'bg-destructive/10 text-destructive',
};

const severityIcon: Record<AuditEntry['severity'], React.ReactNode> = {
  info: <Info size={12} />,
  warning: <AlertTriangle size={12} />,
  critical: <ShieldAlert size={12} />,
};

const PAGE_SIZE = 8;

function targetHref(target: string): string | null {
  const bk = target.match(/bk-\d+/);
  if (bk) return `/bookings/${bk[0]}?as=admin`;
  const usr = target.match(/usr-\d+/);
  if (usr) return `/users/${usr[0]}`;
  const prov = target.match(/^prov-\d+$/);
  if (prov) return `/providers/${prov[0]}`;
  return null;
}

export default function AuditLogScreen() {
  const { audit, ready } = useStore();
  const toast = useToast();
  const loading = !ready;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof categoryFilters)[number]>('All');
  const [severity, setSeverity] = useState<(typeof severityFilters)[number]>('All');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return audit.filter((a) => {
      if (category !== 'All' && a.category !== category) return false;
      if (severity !== 'All' && a.severity !== severity) return false;
      if (!q) return true;
      return [a.actor, a.action, a.target, a.id].some((v) => v.toLowerCase().includes(q));
    });
  }, [audit, query, category, severity]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const exportCsv = () => {
    const header = 'id,time,actor,role,action,target,category,severity,ip';
    const body = filtered
      .map((a) => [a.id, a.at, a.actor, a.actorRole, a.action, a.target, a.category, a.severity, a.ip].map((v) => `"${v}"`).join(','))
      .join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'booknest-audit-log.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.push('success', `Exported ${filtered.length} audit events`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">System</p>
          <h1 className="mt-1 text-2xl font-extrabold text-foreground">Audit log</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every administrative action, blocked double-booking and security event on the platform.
          </p>
        </div>
        <button
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-50"
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      <section className="rounded-2xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search actor, action or target…"
              aria-label="Search audit log"
              className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as typeof category);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {categoryFilters.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All categories' : c}
              </option>
            ))}
          </select>
          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value as typeof severity);
              setPage(1);
            }}
            aria-label="Filter by severity"
            className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm capitalize text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {severityFilters.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All severities' : s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={`au-sk-${i}`} className="h-12" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            {audit.length === 0 ? (
              <EmptyState
                icon={<ListChecks size={24} />}
                title="No audit events yet"
                description="Administrative actions, blocked double-bookings and security events will be recorded here."
              />
            ) : (
              <EmptyState
                icon={<ListChecks size={24} />}
                title="No audit events match"
                description="Try clearing the search or filters."
                actionLabel="Clear filters"
                onAction={() => {
                  setQuery('');
                  setCategory('All');
                  setSeverity('All');
                }}
              />
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Time</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Target</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Severity</th>
                  <th className="px-4 py-3 font-semibold">IP</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const href = targetHref(a.target);
                  return (
                    <tr key={a.id} className="border-b border-border last:border-0 transition-colors hover:bg-muted/40">
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular">{a.at}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{a.actor}</p>
                        <p className="text-xs capitalize text-muted-foreground">{a.actorRole}</p>
                      </td>
                      <td className="px-4 py-3 text-foreground">{a.action}</td>
                      <td className="px-4 py-3">
                        {href ? (
                          <Link href={href} className="font-medium text-primary hover:underline">
                            {a.target}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">{a.target}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-foreground">{a.category}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${severityStyle[a.severity]}`}>
                          {severityIcon[a.severity]} {a.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{a.ip}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <span className="tabular">
            {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} events
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              aria-label="Previous page"
              className="rounded-lg border border-input p-1.5 text-card-foreground transition-all hover:bg-muted active:scale-95 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 font-semibold text-foreground tabular">
              {safePage} / {pages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={safePage === pages}
              aria-label="Next page"
              className="rounded-lg border border-input p-1.5 text-card-foreground transition-all hover:bg-muted active:scale-95 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
