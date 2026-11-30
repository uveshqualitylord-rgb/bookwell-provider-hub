'use client';

import React from 'react';
import type { AdminSection } from '@/app/admin-dashboard/components/AdminShell';
import { useStore, setUserStatusInStore, setBookingStatusInStore } from '@/lib/mockStore';
import { useToast } from '@/components/ui/Toast';
import type { AdminUser, BookingStatus } from '@/lib/mockData';
import ProviderApprovals from '@/app/admin-dashboard/components/ProviderApprovals';
import UsersTable from '@/app/admin-dashboard/components/UsersTable';
import ServicesModeration from '@/app/admin-dashboard/components/ServicesModeration';
import PromoCodesManager from '@/app/admin-dashboard/components/PromoCodesManager';
import RefundCasesManager from '@/app/admin-dashboard/components/RefundCasesManager';
import AllBookingsTable from '@/app/admin-dashboard/components/AllBookingsTable';
import AuditLogScreen from '@/app/admin-dashboard/components/AuditLogScreen';
import MessagesPanel from '@/components/MessagesPanel';

const titles: Record<Exclude<AdminSection, 'overview' | 'audit-log'>, { title: string; sub: string }> = {
  bookings: { title: 'All appointments', sub: 'Every booking across the platform. Open a row for full details.' },
  approvals: { title: 'Provider approvals', sub: 'Review credentials and decide on new provider applications.' },
  users: { title: 'Users', sub: 'Customers, providers and admins. Open a user for their full profile.' },
  services: { title: 'Services', sub: 'Moderate listings, review reported content and manage categories.' },
  'promo-codes': { title: 'Promo codes', sub: 'Create discount codes for providers with a time frame and a usage limit.' },
  messages: { title: 'Messages', sub: 'Provider messages and customer complaints, delivered in real time.' },
  refunds: { title: 'Refunds & complaints', sub: 'Review refund requests, send complaints to the provider for their opinion, then approve or decline.' },
};

export default function AdminSectionContent({ section }: { section: Exclude<AdminSection, 'overview'> }) {
  const toast = useToast();
  const { users, bookings, ready } = useStore();
  const loading = !ready;

  if (section === 'audit-log') return <AuditLogScreen />;

  const meta = titles[section];
  const pending = users.filter((u) => u.status === 'Pending Approval');

  const decide = async (id: string, approve: boolean) => {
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

  const setStatus = async (id: string, status: AdminUser['status']) => {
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

  const setBooking = async (id: string, status: BookingStatus) => {
    const res = await setBookingStatusInStore(id, status);
    if (res.ok) toast.push('success', `Booking ${id} set to ${status.toLowerCase()}`);
    else toast.push('error', res.reason === 'slot_taken' ? 'That slot has since been booked by someone else' : res.reason ?? 'Could not update this booking');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Admin</p>
        <h1 className="mt-1 text-2xl font-extrabold text-foreground">{meta.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{meta.sub}</p>
      </div>

      {section === 'bookings' && <AllBookingsTable bookings={bookings} loading={loading} onStatusChange={setBooking} />}
      {section === 'approvals' && <ProviderApprovals pending={pending} onDecide={decide} loading={loading} />}
      {section === 'users' && <UsersTable users={users} loading={loading} onSetStatus={setStatus} />}
      {section === 'services' && <ServicesModeration />}
      {section === 'promo-codes' && <PromoCodesManager />}
      {section === 'messages' && <MessagesPanel role="admin" />}
      {section === 'refunds' && <RefundCasesManager />}
    </div>
  );
}
