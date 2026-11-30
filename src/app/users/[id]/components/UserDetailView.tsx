'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Mail, CalendarDays, UserX, UserCheck, Users, ShieldCheck } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useStore, setUserStatusInStore } from '@/lib/mockStore';

const statusStyle = {
  Active: 'bg-success/10 text-success',
  Suspended: 'bg-destructive/10 text-destructive',
  'Pending Approval': 'bg-warning/10 text-warning',
} as const;

export default function UserDetailView() {
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const { users, bookings, audit, providers, ready } = useStore();
  const user = users.find((u) => u.id === params?.id);

  if (!ready) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-36" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!user) {
    return <EmptyState icon={<Users size={24} />} title="User not found" description={`No user with id ${params?.id ?? ''} exists.`} />;
  }

  const provider = providers.find((p) => p.userId === user.id);
  const userBookings = bookings.filter((b) =>
    user.role === 'provider'
      ? !!provider && b.providerId === provider.id
      : b.customerEmail.toLowerCase() === user.email.toLowerCase()
  );
  const activity = audit.filter((a) => a.target.includes(user.id) || a.actor === user.name).slice(0, 5);

  const toggle = () => {
    const next = user.status === 'Suspended' ? 'Active' : 'Suspended';
    setUserStatusInStore(user.id, next);
    toast.push(next === 'Suspended' ? 'info' : 'success', `${user.name} ${next === 'Suspended' ? 'suspended' : 'reactivated'}`);
  };

  return (
    <div className="space-y-6">
      <Link href="/admin-dashboard/users" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary">
        <ArrowLeft size={16} /> Back to users
      </Link>

      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center">
        <AppImage src={user.avatar} alt={user.alt} width={88} height={88} className="h-[88px] w-[88px] rounded-2xl object-cover" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">{user.id}</p>
          <h1 className="mt-1 text-2xl font-extrabold text-foreground">{user.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold capitalize text-secondary-foreground">{user.role}</span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusStyle[user.status]}`}>{user.status}</span>
            <span className="flex items-center gap-1.5 text-muted-foreground"><Mail size={14} /> {user.email}</span>
            <span className="flex items-center gap-1.5 text-muted-foreground"><CalendarDays size={14} /> Joined {user.joined}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {provider && (
            <Link href={`/providers/${provider.id}`} className="rounded-lg border border-input px-4 py-2.5 text-sm font-semibold text-card-foreground transition-all hover:bg-muted active:scale-95">
              Public profile
            </Link>
          )}
          {user.status === 'Pending Approval' ? (
            <button
              onClick={() => {
                setUserStatusInStore(user.id, 'Active', true);
                toast.push('success', `${user.name} approved`);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-95"
            >
              <ShieldCheck size={15} /> Approve provider
            </button>
          ) : (
            <button
              onClick={toggle}
              className={`flex items-center gap-1.5 rounded-lg border border-input px-4 py-2.5 text-sm font-semibold transition-all active:scale-95 ${
                user.status === 'Suspended' ? 'text-success hover:bg-success/10' : 'text-destructive hover:bg-destructive/10'
              }`}
            >
              {user.status === 'Suspended' ? <UserCheck size={15} /> : <UserX size={15} />}
              {user.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-bold text-card-foreground">Bookings ({userBookings.length})</h2>
          </div>
          {userBookings.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">No bookings on record for this user.</p>
          ) : (
            <ul className="divide-y divide-border">
              {userBookings.slice(0, 8).map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link href={`/bookings/${b.id}?as=admin`} className="block truncate text-sm font-bold text-card-foreground hover:text-primary hover:underline">
                      {b.serviceTitle}
                    </Link>
                    <p className="text-xs text-muted-foreground">{b.id} · {b.date}, {b.time}</p>
                  </div>
                  <Badge status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold text-card-foreground">Account summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Lifetime bookings</dt><dd className="font-bold text-card-foreground tabular">{user.bookings}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Role</dt><dd className="font-bold capitalize text-card-foreground">{user.role}</dd></div>
              {provider && (
                <>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Rating</dt><dd className="font-bold text-card-foreground tabular">{provider.rating.toFixed(2)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Business</dt><dd className="font-bold text-card-foreground">{provider.business}</dd></div>
                </>
              )}
            </dl>
          </section>
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold text-card-foreground">Recent activity</h2>
            {activity.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No audit events for this user.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {activity.map((a) => (
                  <li key={a.id} className="text-sm">
                    <p className="font-semibold text-card-foreground">{a.action}</p>
                    <p className="text-xs text-muted-foreground">{a.at}</p>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin-dashboard/audit-log" className="mt-4 block text-sm font-semibold text-primary hover:underline">
              Open full audit log
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
