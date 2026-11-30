'use client';

import React, { useState } from 'react';
import { setBookingStatusInStore, respondToRescheduleInStore } from '@/lib/mockStore';
import { useToast } from '@/components/ui/Toast';
import type { ProviderSection } from '@/app/provider-dashboard/components/ProviderShell';
import { useProviderBookings } from '@/app/provider-dashboard/components/useProviderBookings';
import RequestQueue from '@/app/provider-dashboard/components/RequestQueue';
import RescheduleQueue from '@/app/provider-dashboard/components/RescheduleQueue';
import WeekCalendar from '@/app/provider-dashboard/components/WeekCalendar';
import AvailabilityEditor from '@/app/provider-dashboard/components/AvailabilityEditor';
import ServicesManager from '@/app/provider-dashboard/components/ServicesManager';
import EarningsChart from '@/app/provider-dashboard/components/EarningsChart';
import MessagesPanel from '@/components/MessagesPanel';
import ProviderComplaints from '@/app/provider-dashboard/components/ProviderComplaints';
import { useStore } from '@/lib/mockStore';

const meta: Record<Exclude<ProviderSection, 'today'>, { title: string; sub: string }> = {
  requests: { title: 'Booking requests', sub: 'Accept or decline pending requests. Overlapping slots are blocked automatically.' },
  calendar: { title: 'Calendar', sub: 'Your week at a glance — confirmed, pending and blocked time.' },
  availability: { title: 'Availability', sub: 'Set the days and hours customers can book you.' },
  services: { title: 'My services', sub: 'Create, edit and pause the services you offer.' },
  earnings: { title: 'Earnings', sub: 'Weekly payouts and revenue trends.' },
  messages: { title: 'Messages', sub: 'Chat with customers and the admin team in real time.' },
  complaints: { title: 'Complaints', sub: 'Customer complaints sent by the admin. Add your opinion before a refund is decided.' },
};

export default function ProviderSectionContent({ section }: { section: Exclude<ProviderSection, 'today'> }) {
  const toast = useToast();
  const { providers, myProvider } = useStore();
  const { ready, requests, rescheduleRequests } = useProviderBookings();
  const loading = !ready;
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const [rescheduleBusyId, setRescheduleBusyId] = useState<string | null>(null);
  const business = providers.find((p) => p.uuid === myProvider?.uuid)?.business ?? 'Provider';

  const decide = async (id: string, decision: 'accept' | 'reject') => {
    const target = requests.find((r) => r.id === id);
    if (!target) return;
    setLeavingId(id);
    const res = await setBookingStatusInStore(id, decision === 'accept' ? 'Confirmed' : 'Rejected');
    setLeavingId(null);
    if (!res.ok) {
      toast.push('error', res.reason === 'slot_taken' ? `Cannot accept — ${target.time} is already booked` : res.reason ?? 'Could not update this request');
      return;
    }
    toast.push(
      decision === 'accept' ? 'success' : 'info',
      decision === 'accept'
        ? `Accepted ${target.customerName} · ${target.date}, ${target.time}`
        : `Declined ${target.customerName}'s request — the slot is open again`
    );
  };

  const decideReschedule = async (id: string, approve: boolean) => {
    const target = rescheduleRequests.find((r) => r.id === id);
    if (!target) return;
    setRescheduleBusyId(id);
    const res = await respondToRescheduleInStore(id, approve);
    setRescheduleBusyId(null);
    if (!res.ok) {
      toast.push(
        'error',
        res.reason === 'slot_taken' ? `Cannot approve — ${target.newTime} on ${target.newDate} is already booked` : res.reason ?? 'Could not update this request'
      );
      return;
    }
    toast.push(
      approve ? 'success' : 'info',
      approve
        ? `Moved ${target.customerName} to ${target.newDate}, ${target.newTime}`
        : `Declined ${target.customerName}'s reschedule — the original time stays`
    );
  };

  const m = meta[section];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">{business}</p>
        <h1 className="mt-1 text-2xl font-extrabold text-foreground">{m.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{m.sub}</p>
      </div>

      {section === 'requests' && (
        <>
          <RescheduleQueue requests={rescheduleRequests} busyId={rescheduleBusyId} onDecide={decideReschedule} />
          <RequestQueue requests={requests} loading={loading} leavingId={leavingId} onDecide={decide} />
        </>
      )}
      {section === 'calendar' && <WeekCalendar />}
      {section === 'messages' && <MessagesPanel role="provider" />}
      {section === 'complaints' && <ProviderComplaints />}
      {section === 'availability' && (
        <div className="max-w-2xl">
          <AvailabilityEditor />
        </div>
      )}
      {section === 'services' && <ServicesManager />}
      {section === 'earnings' && (
        <div className="max-w-3xl">
          <EarningsChart />
        </div>
      )}
    </div>
  );
}
