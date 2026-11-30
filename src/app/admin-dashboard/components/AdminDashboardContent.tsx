'use client';

import React from 'react';
import Link from 'next/link';
import { BookingStatus, AdminUser } from '@/lib/mockData';
import { useStore, setUserStatusInStore, setBookingStatusInStore } from '@/lib/mockStore';
import { useToast } from '@/components/ui/Toast';
import AdminKpiGrid from '@/app/admin-dashboard/components/AdminKpiGrid';
import BookingsTrendChart from '@/app/admin-dashboard/components/BookingsTrendChart';
import CategoryChart from '@/app/admin-dashboard/components/CategoryChart';
import ProviderApprovals from '@/app/admin-dashboard/components/ProviderApprovals';
import UsersTable from '@/app/admin-dashboard/components/UsersTable';
import ServicesModeration from '@/app/admin-dashboard/components/ServicesModeration';
import AllBookingsTable from '@/app/admin-dashboard/components/AllBookingsTable';
import Skeleton from '@/components/ui/Skeleton';

export default function AdminDashboardContent() {
  const toast = useToast();
  const { users, bookings, ready } = useStore();
  const loading = !ready;

  const pendingProviders = users.filter((u) => u.status === 'Pending Approval');

  const decideProvider = async (id: string, approve: boolean) => {
    const target = users.find((u) => u.id === id);
    if (!target) return;
    const res = await setUserStatusInStore(id, approve ? 'Active' : 'Suspended', true);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not update this application');
      return;
    }
    toast.push(
      approve ? 'success' : 'info',
      approve ? `${target.name} approved — their services are now bookable` : `${target.name}'s application was declined`
    );
  };

  const setUserStatus = async (id: string, status: AdminUser['status']) => {
    const target = users.find((u) => u.id === id);
    const res = await setUserStatusInStore(id, status);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not update this user');
      return;
    }
    if (target) {
      toast.push(
        status === 'Suspended' ? 'info' : 'success',
        status === 'Suspended' ? `${target.name} suspended` : `${target.name} reactivated`
      );
    }
  };

  const setBookingStatus = async (id: string, status: BookingStatus) => {
    const res = await setBookingStatusInStore(id, status);
    if (res.ok) toast.push('success', `Booking ${id} set to ${status.toLowerCase()}`);
    else toast.push('error', res.reason === 'slot_taken' ? 'That slot has since been booked by someone else' : res.reason ?? 'Could not update this booking');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Live data</p>
          <h1 className="mt-1 text-2xl font-extrabold text-foreground">Platform overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pendingProviders.length > 0
              ? `${pendingProviders.length} provider ${pendingProviders.length === 1 ? 'application is' : 'applications are'} waiting for review.`
              : 'No provider applications are waiting for review.'}
          </p>
        </div>
        <Link
          href="/admin-dashboard/audit-log"
          className="rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
        >
          View audit log
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-40 xl:col-span-2" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40 xl:col-span-2" />
        </div>
      ) : (
        <AdminKpiGrid pendingProviders={pendingProviders.length} />
      )}

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <BookingsTrendChart />
        <CategoryChart />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <ProviderApprovals pending={pendingProviders} onDecide={decideProvider} loading={loading} />
        <ServicesModeration />
      </div>

      <UsersTable users={users} loading={loading} onSetStatus={setUserStatus} />
      <AllBookingsTable bookings={bookings} loading={loading} onStatusChange={setBookingStatus} />
    </div>
  );
}