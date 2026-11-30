'use client';

import React, { useMemo, useState } from 'react';
import { Search, ClipboardList, ChevronLeft, ChevronRight, SlidersHorizontal, Check, ArrowUpDown } from 'lucide-react';
import type { Booking, BookingStatus } from '@/lib/mockData';
import Badge from '@/components/ui/Badge';
import PaymentBadge from '@/components/ui/PaymentBadge';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import StatusMenu from '@/app/provider-dashboard/components/StatusMenu';
import Link from 'next/link';

interface AllBookingsTableProps {
  bookings: Booking[];
  loading: boolean;
  onStatusChange: (id: string, status: BookingStatus) => void;
}

type ColumnKey = 'service' | 'customer' | 'provider' | 'when' | 'duration' | 'payment' | 'price' | 'status';

const columnLabels: { key: ColumnKey; label: string }[] = [
  { key: 'service', label: 'Service' },
  { key: 'customer', label: 'Customer' },
  { key: 'provider', label: 'Provider' },
  { key: 'when', label: 'Date & time' },
  { key: 'duration', label: 'Duration' },
  { key: 'payment', label: 'Payment' },
  { key: 'price', label: 'Price' },
  { key: 'status', label: 'Status' },
];

const statusFilters: ('All' | BookingStatus)[] = [
  'All',
  'Pending',
  'Confirmed',
  'In Progress',
  'Completed',
  'Cancelled',
  'Rejected',
];

const PAGE_SIZE = 6;

type BookingSortKey = 'service' | 'customer' | 'when' | 'price';

export default function AllBookingsTable({ bookings, loading, onStatusChange }: AllBookingsTableProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'All' | BookingStatus>('All');
  const [page, setPage] = useState(1);
  const [colMenu, setColMenu] = useState(false);
  const [visible, setVisible] = useState<Record<ColumnKey, boolean>>({
    service: true,
    customer: true,
    provider: true,
    when: true,
    duration: true,
    payment: true,
    price: true,
    status: true,
  });
  const [sortKey, setSortKey] = useState<BookingSortKey | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const th = 'px-3 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground';

  // De-duplicate bookings that appear in more than one source list.
  const unique = useMemo(() => {
    const seen = new Set<string>();
    return bookings.filter((b) => {
      if (seen.has(b.id)) return false;
      seen.add(b.id);
      return true;
    });
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = unique.filter((b) => {
      if (status !== 'All' && b.status !== status) return false;
      if (
        q &&
        !(
          b.id.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.providerName.toLowerCase().includes(q) ||
          b.serviceTitle.toLowerCase().includes(q)
        )
      )
        return false;
      return true;
    });
    if (!sortKey) return list;
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'service') return a.serviceTitle.localeCompare(b.serviceTitle) * dir;
      if (sortKey === 'customer') return a.customerName.localeCompare(b.customerName) * dir;
      if (sortKey === 'price') return (a.price - b.price) * dir;
      return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`) * dir;
    });
  }, [unique, query, status, sortKey, sortDir]);

  const toggleSort = (key: BookingSortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortTh = (key: BookingSortKey, label: React.ReactNode, extra = '') => (
    <th className={`${th} ${extra}`}>
      <button
        onClick={() => toggleSort(key)}
        className={`inline-flex items-center gap-1 uppercase tracking-wider transition-colors ${
          sortKey === key ? 'text-primary' : 'hover:text-foreground'
        }`}
      >
        {label}
        <ArrowUpDown size={12} />
      </button>
    </th>
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const countFor = (s: 'All' | BookingStatus) =>
    s === 'All' ? unique.length : unique.filter((b) => b.status === s).length;

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">All appointments</h2>
          <p className="text-xs text-muted-foreground tabular">
            {filtered.length} bookings · click any status badge to override it
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, customer, provider…"
              aria-label="Search appointments"
              className="w-64 rounded-lg border border-input bg-card py-2 pl-9 pr-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="relative">
            <button
              onClick={() => setColMenu((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={colMenu}
              className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <SlidersHorizontal size={15} /> Columns
            </button>
            {colMenu && (
              <div
                role="menu"
                className="absolute right-0 z-30 mt-2 w-48 rounded-xl border border-border bg-card p-1.5 shadow-xl animate-pop-in"
              >
                {columnLabels.map((c) => (
                  <button
                    key={`col-${c.key}`}
                    role="menuitemcheckbox"
                    aria-checked={visible[c.key]}
                    onClick={() => setVisible((v) => ({ ...v, [c.key]: !v[c.key] }))}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-card-foreground transition-colors hover:bg-muted"
                  >
                    {c.label}
                    {visible[c.key] && <Check size={14} className="text-primary" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-border px-5 pt-2 scrollbar-thin">
        {statusFilters.map((s) => (
          <button
            key={`sf-${s}`}
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
            className={`relative whitespace-nowrap px-3 pb-2.5 pt-1.5 text-sm font-semibold transition-colors ${
              status === s ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {s}
            <span
              className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular ${
                status === s ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
              }`}
            >
              {countFor(s)}
            </span>
            {status === s && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={`ab-${i + 1}`} className="h-12" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="p-4">
          {unique.length === 0 ? (
            <EmptyState
              icon={<ClipboardList size={26} />}
              title="No bookings yet"
              description="Nothing has been booked on the platform so far. New bookings from customers will appear here as soon as they are made."
            />
          ) : (
            <EmptyState
              icon={<ClipboardList size={26} />}
              title="No appointments match"
              description="Try a different status tab or search term. Every booking made on the platform appears in this table."
              actionLabel="Reset filters"
              onAction={() => {
                setQuery('');
                setStatus('All');
              }}
            />
          )}
        </div>
      ) : (
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className={`${th} pl-5`}>ID</th>
                {visible.service && sortTh('service', 'Service')}
                {visible.customer && sortTh('customer', 'Customer')}
                {visible.provider && <th className={th}>Provider</th>}
                {visible.when && sortTh('when', <>Date &amp; time</>)}
                {visible.duration && <th className={th}>Duration</th>}
                {visible.payment && <th className={th}>Payment</th>}
                {visible.price && sortTh('price', 'Price', 'text-right')}
                {visible.status && <th className={`${th} pr-5`}>Status</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((b) => (
                <tr key={b.id} className="transition-colors hover:bg-muted/50">
                  <td className="py-3 pl-5 pr-3 font-mono text-xs font-semibold">
                    <Link href={`/bookings/${b.id}?as=admin`} className="text-primary hover:underline">
                      {b.id}
                    </Link>
                  </td>
                  {visible.service && (
                    <td className="max-w-[220px] px-3 py-3">
                      <p className="truncate font-bold text-card-foreground">{b.serviceTitle}</p>
                    </td>
                  )}
                  {visible.customer && (
                    <td className="px-3 py-3">
                      <p className="font-semibold text-card-foreground">{b.customerName}</p>
                      <p className="max-w-[160px] truncate text-xs text-muted-foreground">{b.customerEmail}</p>
                    </td>
                  )}
                  {visible.provider && <td className="px-3 py-3 text-card-foreground">{b.providerName}</td>}
                  {visible.when && (
                    <td className="px-3 py-3 text-card-foreground tabular">
                      <p>{b.date}</p>
                      <p className="text-xs text-muted-foreground">{b.time}</p>
                    </td>
                  )}
                  {visible.duration && (
                    <td className="px-3 py-3 text-muted-foreground tabular">{b.durationMin} min</td>
                  )}
                  {visible.payment && (
                                        <td className="px-3 py-3"><PaymentBadge status={b.payment} /></td>
                  )}
                  {visible.price && (
                    <td className="px-3 py-3 text-right font-extrabold text-card-foreground tabular">${b.price}</td>
                  )}
                  {visible.status && (
                    <td className="py-3 pl-3 pr-5">
                      <StatusMenu
                        current={b.status}
                        onChange={(s) => onStatusChange(b.id, s)}
                        options={['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected', 'No-show']}
                      >
                        <Badge status={b.status} />
                      </StatusMenu>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3 sm:flex-row">
          <p className="text-sm text-muted-foreground tabular">
            Showing{' '}
            <span className="font-bold text-foreground">
              {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}
            </span>{' '}
            of <span className="font-bold text-foreground">{filtered.length}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage(Math.max(1, safePage - 1))}
              disabled={safePage === 1}
              aria-label="Previous page"
              className="rounded-lg border border-input p-2 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={`bp-${p}`}
                onClick={() => setPage(p)}
                aria-current={p === safePage ? 'page' : undefined}
                className={`h-9 w-9 rounded-lg text-sm font-semibold transition-all duration-150 active:scale-95 tabular ${
                  p === safePage
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-input text-card-foreground hover:bg-muted'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage(Math.min(totalPages, safePage + 1))}
              disabled={safePage === totalPages}
              aria-label="Next page"
              className="rounded-lg border border-input p-2 text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}