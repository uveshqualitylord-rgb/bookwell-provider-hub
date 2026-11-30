'use client';

import React, { useMemo, useState } from 'react';
import { Search, UserX, UserCheck, ArrowUpDown, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import Link from 'next/link';
import type { AdminUser, Role } from '@/lib/mockData';

interface UsersTableProps {
  users: AdminUser[];
  loading: boolean;
  onSetStatus: (id: string, status: AdminUser['status']) => void;
}

type SortKey = 'name' | 'joined' | 'bookings';

const roleStyle: Record<Role, string> = {
  customer: 'bg-info/10 text-info',
  provider: 'bg-primary/10 text-primary',
  admin: 'bg-accent/10 text-accent',
};

const statusStyle: Record<AdminUser['status'], string> = {
  Active: 'bg-success/10 text-success',
  Suspended: 'bg-destructive/10 text-destructive',
  'Pending Approval': 'bg-warning/10 text-warning',
};

const PAGE_SIZE_OPTIONS = [5, 10];

export default function UsersTable({ users, loading, onSetStatus }: UsersTableProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | Role>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminUser['status']>('all');
  const [sortKey, setSortKey] = useState<SortKey>('joined');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (q && !(u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))) return false;
      return true;
    });
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortKey === 'bookings') return (a.bookings - b.bookings) * dir;
      return (new Date(a.joined).getTime() - new Date(b.joined).getTime()) * dir;
    });
  }, [users, query, roleFilter, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const toggleRow = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const toggleAll = () => {
    if (allSelected) setSelected((prev) => prev.filter((id) => !rows.some((r) => r.id === id)));
    else setSelected((prev) => Array.from(new Set([...prev, ...rows.map((r) => r.id)])));
  };

  const bulkSuspend = () => {
    selected.forEach((id) => onSetStatus(id, 'Suspended'));
    setSelected([]);
  };

  const sortHeader = (key: SortKey, label: string) => (
    <button
      onClick={() => toggleSort(key)}
      className={`flex items-center gap-1 text-xs font-bold uppercase tracking-wider transition-colors ${
        sortKey === key ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      {label}
      <ArrowUpDown size={12} />
    </button>
  );

  const select =
    'rounded-lg border border-input bg-card px-3 py-2 text-sm font-medium text-card-foreground focus:outline-none focus:ring-2 focus:ring-ring';

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Registered users</h2>
          <p className="text-xs text-muted-foreground tabular">{filtered.length} of {users.length} accounts</p>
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
              placeholder="Search name or email…"
              aria-label="Search users"
              className="w-56 rounded-lg border border-input bg-card py-2 pl-9 pr-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'all' | Role);
              setPage(1);
            }}
            className={select}
          >
            <option value="all">All roles</option>
            <option value="customer">Customers</option>
            <option value="provider">Providers</option>
            <option value="admin">Admins</option>
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | AdminUser['status']);
              setPage(1);
            }}
            className={select}
          >
            <option value="all">Any status</option>
            <option value="Active">Active</option>
            <option value="Pending Approval">Pending approval</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-b border-border bg-primary/5 px-5 py-2.5 animate-slide-up">
          <p className="text-sm font-semibold text-primary tabular">{selected.length} selected</p>
          <div className="flex gap-2">
            <button
              onClick={() => setSelected([])}
              className="rounded-lg border border-input px-3 py-1.5 text-xs font-bold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              Clear
            </button>
            <button
              onClick={bulkSuspend}
              className="flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-1.5 text-xs font-bold text-destructive-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
            >
              <UserX size={13} /> Suspend selected
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={`ut-${i + 1}`} className="h-14" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<Users size={26} />}
            title="No users match these filters"
            description="Try a different role or status, or clear the search box to see every registered account."
            actionLabel="Clear filters"
            onAction={() => {
              setQuery('');
              setRoleFilter('all');
              setStatusFilter('all');
            }}
          />
        </div>
      ) : (
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="w-10 px-5 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                </th>
                <th className="px-3 py-3">{sortHeader('name', 'User')}</th>
                <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Role</th>
                <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Status</th>
                <th className="px-3 py-3">{sortHeader('joined', 'Joined')}</th>
                <th className="px-3 py-3 text-right">{sortHeader('bookings', 'Bookings')}</th>
                <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((u) => (
                <tr
                  key={u.id}
                  className={`group transition-colors hover:bg-muted/50 ${selected.includes(u.id) ? 'bg-primary/5' : ''}`}
                >
                  <td className="px-5 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${u.name}`}
                      checked={selected.includes(u.id)}
                      onChange={() => toggleRow(u.id)}
                      className="h-4 w-4 rounded border-input accent-primary"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <AppImage
                        src={u.avatar}
                        alt={u.alt}
                        width={36}
                        height={36}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <Link href={`/users/${u.id}`} className="block truncate font-bold text-card-foreground hover:text-primary hover:underline">
                          {u.name}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${roleStyle[u.role]}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[u.status]}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground tabular">{u.joined}</td>
                  <td className="px-3 py-3 text-right font-bold text-card-foreground tabular">{u.bookings}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1.5 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
                      {u.status === 'Suspended' ? (
                        <button
                          onClick={() => onSetStatus(u.id, 'Active')}
                          aria-label={`Reactivate ${u.name}`}
                          title="Reactivate this account"
                          className="rounded-lg border border-input p-2 text-success transition-all duration-150 hover:bg-success/10 active:scale-95"
                        >
                          <UserCheck size={15} />
                        </button>
                      ) : (
                        <button
                          onClick={() => onSetStatus(u.id, 'Suspended')}
                          aria-label={`Suspend ${u.name}`}
                          title="Suspend — user can no longer sign in or book"
                          className="rounded-lg border border-input p-2 text-destructive transition-all duration-150 hover:bg-destructive/10 active:scale-95"
                        >
                          <UserX size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3 sm:flex-row">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <label htmlFor="users-page-size">Rows</label>
            <select
              id="users-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className={select}
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={`ps-${n}`} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span className="tabular">
              {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
            </span>
          </div>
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
                key={`up-${p}`}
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