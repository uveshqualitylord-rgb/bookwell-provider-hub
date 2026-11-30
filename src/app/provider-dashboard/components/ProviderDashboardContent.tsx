'use client';

import React, { useState } from 'react';
import { BookingStatus } from '@/lib/mockData';
import { setBookingStatusInStore, respondToRescheduleInStore } from '@/lib/mockStore';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { useProviderBookings } from '@/app/provider-dashboard/components/useProviderBookings';
import ProviderKpiGrid from '@/app/provider-dashboard/components/ProviderKpiGrid';
import RequestQueue from '@/app/provider-dashboard/components/RequestQueue';
import RescheduleQueue from '@/app/provider-dashboard/components/RescheduleQueue';
import TodaySchedule from '@/app/provider-dashboard/components/TodaySchedule';
import WeekCalendar from '@/app/provider-dashboard/components/WeekCalendar';
import AvailabilityEditor from '@/app/provider-dashboard/components/AvailabilityEditor';
import ServicesManager from '@/app/provider-dashboard/components/ServicesManager';
import EarningsChart from '@/app/provider-dashboard/components/EarningsChart';
import Skeleton from '@/components/ui/Skeleton';

export default function ProviderDashboardContent() {
  const toast = useToast();
  const { profile } = useAuth();
  const { ready, mine, requests, rescheduleRequests, today } = useProviderBookings();
  const loading = !ready;
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const [rescheduleBusyId, setRescheduleBusyId] = useState<string | null>(null);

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
    if (decision === 'accept') {
      toast.push('success', `Accepted ${target.customerName} · ${target.date}, ${target.time}`);
    } else {
      toast.push('info', `Declined ${target.customerName}'s request — the slot is open again`);
    }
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

  const updateStatus = async (id: string, status: BookingStatus) => {
    const res = await setBookingStatusInStore(id, status);
    if (res.ok) toast.push('success', `Appointment ${id} marked ${status.toLowerCase()}`);
    else toast.push('error', res.reason ?? 'Could not update status');
  };

  const pendingApproval = profile?.status === 'Pending Approval';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Today</p>
          <h1 className="mt-1 text-2xl font-extrabold text-foreground">Welcome, {(profile?.full_name ?? '').split(' ')[0] || 'provider'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {requests.length > 0
              ? `${requests.length} booking ${requests.length === 1 ? 'request is' : 'requests are'} waiting for your response.`
              : 'No pending requests right now.'}
          </p>
        </div>
      </div>

      {pendingApproval && (
        <div className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm font-medium text-warning">
          Your provider account is awaiting admin approval. Customers can book you once it is approved.
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-36 xl:col-span-2" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36 xl:col-span-2" />
        </div>
      ) : (
        <ProviderKpiGrid pending={requests.length} today={today} all={mine} />
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <RequestQueue
          requests={requests}
          loading={loading}
          leavingId={leavingId}
          onDecide={decide}
        />
        <TodaySchedule items={today} loading={loading} onStatusChange={updateStatus} />
      </div>

      <RescheduleQueue requests={rescheduleRequests} busyId={rescheduleBusyId} onDecide={decideReschedule} />

      <WeekCalendar />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <ServicesManager />
        <div className="space-y-6">
          <EarningsChart />
          <AvailabilityEditor />
        </div>
      </div>
    </div>
  );
}