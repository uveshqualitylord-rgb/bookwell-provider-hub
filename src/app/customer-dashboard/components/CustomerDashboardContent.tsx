'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { Booking } from '@/lib/mockData';
import { useStore, requestRefundInStore, submitReviewInStore, requestRescheduleInStore } from '@/lib/mockStore';
import { useBookNestPayments } from '@/lib/payments-actions';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import CustomerKpiGrid from '@/app/customer-dashboard/components/CustomerKpiGrid';
import BookingsTabs from '@/app/customer-dashboard/components/BookingsTabs';
import ProfileForm from '@/app/customer-dashboard/components/ProfileForm';
import SpendChart from '@/app/customer-dashboard/components/SpendChart';
import CancelBookingModal from '@/app/customer-dashboard/components/CancelBookingModal';
import RescheduleBookingModal from '@/app/customer-dashboard/components/RescheduleBookingModal';
import ReviewModal from '@/app/customer-dashboard/components/ReviewModal';
import Skeleton from '@/components/ui/Skeleton';

export default function CustomerDashboardContent() {
  const toast = useToast();
  const store = useStore();
  const { profile } = useAuth();
  const payments = useBookNestPayments();
  const bookings = useMemo(
    () => store.bookings.filter((b) => b.customerEmail === profile?.email),
    [store.bookings, profile?.email]
  );
  const loading = !store.ready;
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const confirmCancel = async (reasonCategory: string, reasonDetail: string) => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    if (target.status === 'Completed') {
      const r = await requestRefundInStore(target.uuid ?? target.id, reasonCategory, reasonDetail);
      if (r.ok) {
        setCancelTarget(null);
        toast.push('success', `Refund request for ${target.id} sent to the admin for review`);
      } else {
        toast.push(
          'error',
          r.reason === 'already_requested' ? 'A refund request is already open for this booking' : r.reason ?? 'Could not send your refund request'
        );
      }
      return;
    }
    setCancelTarget(null);
    setRemovingId(target.id);
    const res = await payments.cancel(target.uuid ?? target.id, reasonCategory, reasonDetail);
    setRemovingId(null);
    if (res.ok) {
      const refundAmount = 'refunded' in res ? res.refunded : 0;
      const refundNote =
        refundAmount > 0
          ? ` — $${refundAmount.toFixed(2)} refunded`
          : target.payment === 'Paid' ?' — no refund applies this close to the appointment' :'';
      toast.push('success', `Booking ${target.id} cancelled, slot released${refundNote}`);
    } else {
      toast.push('error', res.reason ?? 'Could not cancel this booking');
    }
  };

  const submitReview = async (rating: number, comment: string) => {
    if (!reviewTarget) return false;
    const res = await submitReviewInStore(reviewTarget.id, rating, comment);
    if (!res.ok) {
      toast.push('error', res.reason === 'already_reviewed' ? 'You already reviewed this booking' : res.reason ?? 'Could not post your review');
      return false;
    }
    toast.push('success', `Thanks! Your ${rating}★ review for ${reviewTarget.providerName} is live`);
    setReviewTarget(null);
    return true;
  };

  const confirmReschedule = async (dateKey: string, time: string, reason: string) => {
    if (!rescheduleTarget) return;
    const target = rescheduleTarget;
    const res = await requestRescheduleInStore(target.uuid ?? target.id, dateKey, time, reason);
    if (res.ok) {
      setRescheduleTarget(null);
      toast.push('success', `Reschedule request sent to ${target.providerName} for approval`);
    } else {
      const msg: Record<string, string> = {
        already_rescheduled: 'This booking was already rescheduled once',
        request_pending: 'A reschedule request is already waiting for the provider',
        slot_taken: 'That time was just taken. Please pick another.',
        not_reschedulable: 'This booking can no longer be rescheduled',
      };
      toast.push('error', (res.reason && msg[res.reason]) || res.reason || 'Could not send your request');
    }
  };

  const firstName = (profile?.full_name ?? '').split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">My BookNest</p>
          <h1 className="mt-1 text-2xl font-extrabold text-foreground">Welcome back, {firstName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track upcoming appointments, review past visits and manage your profile.
          </p>
        </div>
        <Link
          href="/service-discovery"
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
        >
          <Search size={16} /> Book another service
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-40 md:col-span-2" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <CustomerKpiGrid bookings={bookings} />
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <BookingsTabs
          bookings={bookings}
          loading={loading}
          removingId={removingId}
          onCancel={setCancelTarget}
          onReview={setReviewTarget}
          onReschedule={setRescheduleTarget}
        />
        <SpendChart />
      </div>

      <ProfileForm />

      <CancelBookingModal
        booking={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
      />
      <RescheduleBookingModal
        booking={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        onConfirm={confirmReschedule}
      />
      <ReviewModal
        booking={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSubmit={submitReview}
      />
    </div>
  );
}