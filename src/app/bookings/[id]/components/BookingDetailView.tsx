'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft, CalendarDays, Clock, MapPin, CreditCard, User, Mail, StickyNote, XCircle, Star, RotateCcw, CheckCircle2, CircleDot, Download, Loader2, CalendarClock,
} from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import Badge from '@/components/ui/Badge';
import PaymentBadge from '@/components/ui/PaymentBadge';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import type { BookingStatus } from '@/lib/mockData';
import { hasSlotPassed } from '@/lib/mockData';
import { useStore, getProvider, setBookingStatusInStore, requestRefundInStore, requestRescheduleInStore } from '@/lib/mockStore';
import { useBookNestPayments } from '@/lib/payments-actions';
import Modal from '@/components/ui/Modal';
import CancelBookingModal from '@/app/customer-dashboard/components/CancelBookingModal';
import RescheduleBookingModal from '@/app/customer-dashboard/components/RescheduleBookingModal';
import { useAuth } from '@/contexts/AuthContext';

function timeline(status: BookingStatus) {
  const failed = status === 'Cancelled' || status === 'Rejected' || status === 'No-show';
  const order: BookingStatus[] = ['Pending', 'Confirmed', 'In Progress', 'Completed'];
  const idx = order.indexOf(status);
  const steps = [
    { id: 'tl-1', label: 'Request sent', done: true },
    { id: 'tl-2', label: 'Provider confirmed', done: idx >= 1 },
    { id: 'tl-3', label: 'Appointment in progress', done: idx >= 2 },
    { id: 'tl-4', label: 'Completed', done: idx >= 3 },
  ];
  return { steps, failed };
}

export default function BookingDetailView() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const role = search?.get('as') ?? 'customer';
  const toast = useToast();
  const { profile } = useAuth();
  const { bookings, services, ready, reschedules } = useStore();
  const payments = useBookNestPayments();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const handledRef = useRef(false);
  const booking = bookings.find((b) => b.id === params?.id);

  const paymentParam = search?.get('payment');
  const sessionId = search?.get('session_id');

  useEffect(() => {
    if (handledRef.current || !ready) return;
    if (paymentParam === 'success' && sessionId) {
      handledRef.current = true;
      setVerifying(true);
      payments.confirm(sessionId).then((res) => {
        setVerifying(false);
        if (res.ok && res.status === 'paid') toast.push('success', 'Payment received. Your booking is finalized.');
        else if (res.status === 'pending') toast.push('error', 'Payment is still processing. Refresh in a moment.');
        else toast.push('error', res.reason ?? 'We could not verify your payment.');
        router.replace(`/bookings/${params?.id}`);
      });
    } else if (paymentParam === 'cancelled') {
      handledRef.current = true;
      toast.push('error', 'Checkout was cancelled. You can pay any time from this page.');
      router.replace(`/bookings/${params?.id}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, paymentParam, sessionId]);

  const payNow = async () => {
    if (!booking?.uuid) return;
    setPaying(true);
    const res = await payments.startCheckout(booking.uuid);
    if (res.ok && res.url) {
      window.location.href = res.url;
      return;
    }
    setPaying(false);
    toast.push('error', res.reason ?? 'Could not open checkout.');
  };

  if (!ready) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!booking) {
    return (
      <EmptyState
        icon={<CalendarDays size={24} />}
        title="Booking not found"
        description={`We couldn't find a booking with reference ${params?.id ?? ''}.`}
      />
    );
  }

  const service = services.find((s) => s.id === booking.serviceId);
  const provider = (booking.providerId ? getProvider(booking.providerId) : undefined) ?? (service ? getProvider(service.providerId) : undefined);
  const providerByName = provider ?? undefined;
  const { steps, failed } = timeline(booking.status);
  const canCancel = booking.status === 'Confirmed' || booking.status === 'Pending';
  const needsPayment = profile?.role === 'customer' && (booking.payment === 'Unpaid' || booking.payment === 'Failed') && canCancel;
  const backHref =
    role === 'admin' ? '/admin-dashboard/bookings' : role === 'provider' ? '/provider-dashboard/requests' : '/customer-dashboard/bookings';

  const doCancel = async () => {
    setCancelOpen(false);
    if (role === 'admin' || role === 'provider') {
      await setBookingStatusInStore(booking.id, 'Cancelled');
      toast.push('success', `Booking ${booking.id} cancelled — slot released for other customers`);
    }
  };

  const confirmCustomerCancel = async (reasonCategory: string, reasonDetail: string) => {
    if (booking.status === 'Completed') {
      const r = await requestRefundInStore(booking.uuid ?? booking.id, reasonCategory, reasonDetail);
      if (r.ok) {
        setCancelOpen(false);
        toast.push('success', 'Refund request sent to the admin for review');
      } else {
        toast.push('error', r.reason === 'already_requested' ? 'A refund request is already open' : r.reason ?? 'Could not send your refund request');
      }
      return;
    }
    setCancelOpen(false);
    const res = await payments.cancel(booking.uuid ?? booking.id, reasonCategory, reasonDetail);
    if (res.ok) {
      toast.push('success', (res.refunded ?? 0) > 0 ? `Booking cancelled — $${(res.refunded ?? 0).toFixed(2)} refunded` : 'Booking cancelled — slot released');
    } else {
      toast.push('error', res.reason ?? 'Could not cancel this booking');
    }
  };

  const isCustomerView = role !== 'admin' && role !== 'provider';
  const pendingReschedule = reschedules.find((r) => r.bookingUuid === booking.uuid && r.status === 'Pending');
  const alreadyRescheduled = (booking.rescheduleCount ?? 0) >= 1;
  const canReschedule =
    isCustomerView && canCancel && !hasSlotPassed(booking.dateKey, booking.time) && !pendingReschedule && !alreadyRescheduled && profile?.role === 'customer';

  const confirmReschedule = async (dateKey: string, time: string, reason: string) => {
    const res = await requestRescheduleInStore(booking.uuid ?? booking.id, dateKey, time, reason);
    if (res.ok) {
      setRescheduleOpen(false);
      toast.push('success', `Reschedule request sent to ${booking.providerName} for approval`);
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

  const canRequestRefund =
    isCustomerView && booking.status === 'Completed' && booking.payment === 'Paid' && (!booking.refundState || booking.refundState === 'none' || booking.refundState === 'rejected');
  const refundNote =
    booking.refundState === 'requested' ? 'Refund requested — waiting for admin review'
    : booking.refundState === 'pending' ? 'Refund approved — processing'
    : booking.refundState === 'refunded' ? `Refunded $${(booking.refundAmount ?? 0).toFixed(2)} to your original payment method`
    : booking.refundState === 'partially_refunded' ? `Partly refunded: $${(booking.refundAmount ?? 0).toFixed(2)} (${booking.refundPercent ?? 0}%)`
    : booking.refundState === 'not_eligible' ? 'No refund applied (cancelled within 2 hours of the appointment)'
    : booking.refundState === 'rejected' ? 'Your refund request was declined'
    : null;
  const rows = [
    { id: 'r-date', icon: <CalendarDays size={16} />, label: 'Date', value: booking.date },
    { id: 'r-time', icon: <Clock size={16} />, label: 'Time', value: `${booking.time} · ${booking.durationMin} minutes` },
    { id: 'r-loc', icon: <MapPin size={16} />, label: 'Location', value: service?.location ?? 'Shared after confirmation' },
    { id: 'r-pay', icon: <CreditCard size={16} />, label: 'Payment', value: <span className="inline-flex items-center gap-2"><PaymentBadge status={booking.payment} /> ${Math.max(booking.price - (booking.discountAmount ?? 0), 0).toFixed(2)}{booking.promoCode ? ` · promo ${booking.promoCode}` : ''}</span> },
    ...(booking.paidAt ? [{ id: 'r-paid', icon: <CheckCircle2 size={16} />, label: 'Paid on', value: booking.paidAt }] : []),
    ...(booking.receiptNo ? [{ id: 'r-rct', icon: <Download size={16} />, label: 'Receipt no.', value: booking.receiptNo }] : []),
  ];

  return (
    <div className="space-y-6">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary">
        <ArrowLeft size={16} /> Back to bookings
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">Booking {booking.id}</p>
          <h1 className="mt-1 text-2xl font-extrabold text-foreground">{booking.serviceTitle}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge status={booking.status} />
            <span className="text-sm text-muted-foreground">with {booking.providerName}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {verifying && (
            <span className="flex items-center gap-1.5 rounded-lg bg-muted px-4 py-2.5 text-sm font-semibold text-muted-foreground">
              <Loader2 size={15} className="animate-spin" /> Verifying payment…
            </span>
          )}
          {needsPayment && (
            <button
              onClick={payNow}
              disabled={paying}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-60"
            >
              {paying ? <Loader2 size={15} className="animate-spin" /> : <CreditCard size={15} />} Pay ${(Math.max(booking.price - (booking.discountAmount ?? 0), 0) + (booking.bookingFee ?? 0)).toFixed(2)}
            </button>
          )}
          {booking.payment === 'Paid' && booking.receiptNo && (
            <Link
              href={`/bookings/${booking.id}/receipt`}
              className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-95"
            >
              <Download size={15} /> Download receipt
            </Link>
          )}
          {booking.status === 'Completed' && !booking.reviewed && (
            <Link href="/customer-dashboard/reviews" className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-accent-foreground transition-all hover:opacity-90 active:scale-95">
              <Star size={15} /> Write review
            </Link>
          )}
          {(booking.status === 'Completed' || booking.status === 'Cancelled' || booking.status === 'Rejected') && (
            <Link href="/service-details" className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-95">
              <RotateCcw size={15} /> Rebook
            </Link>
          )}
          {canReschedule && (
            <button
              onClick={() => setRescheduleOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-95"
            >
              <CalendarClock size={15} /> Reschedule
            </button>
          )}
          {canCancel && (
            <button
              onClick={() => setCancelOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-destructive transition-all hover:bg-destructive/10 active:scale-95"
            >
              <XCircle size={15} /> Cancel booking
            </button>
          )}
          {canRequestRefund && (
            <button
              onClick={() => setCancelOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-95"
            >
              <RotateCcw size={15} /> Request refund
            </button>
          )}
        </div>
      </div>

      {pendingReschedule && (
        <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-card-foreground">
          <CalendarClock size={18} className="mt-0.5 shrink-0 text-warning" />
          <p>
            Reschedule requested: <span className="font-bold">{pendingReschedule.newDate} at {pendingReschedule.newTime}</span>. Waiting for {booking.providerName} to approve. Your current time ({booking.date}, {booking.time}) stays booked until then.
          </p>
        </div>
      )}
      {!pendingReschedule && alreadyRescheduled && isCustomerView && (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">This booking has already been rescheduled once and cannot be moved again.</p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-2xl border border-border bg-card">
            <AppImage src={booking.image} alt={booking.alt} width={900} height={320} className="h-52 w-full object-cover" />
            <dl className="grid gap-4 p-5 sm:grid-cols-2">
              {rows.map((r) => (
                <div key={r.id} className="flex items-start gap-3">
                  <span className="mt-0.5 text-primary">{r.icon}</span>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{r.label}</dt>
                    <dd className="text-sm font-semibold text-card-foreground">{r.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            {booking.note && (
              <div className="border-t border-border p-5">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <StickyNote size={14} /> Note to provider
                </p>
                <p className="mt-1.5 text-sm text-card-foreground">{booking.note}</p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold text-card-foreground">Status timeline</h2>
            {failed ? (
              <p className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                This booking ended as {booking.status.toLowerCase()}. The time slot has been released.
              </p>
            ) : (
              <ol className="mt-4 space-y-4">
                {steps.map((s) => (
                  <li key={s.id} className="flex items-center gap-3">
                    {s.done ? <CheckCircle2 size={20} className="text-success" /> : <CircleDot size={20} className="text-muted-foreground/50" />}
                    <span className={`text-sm font-semibold ${s.done ? 'text-card-foreground' : 'text-muted-foreground'}`}>{s.label}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold text-card-foreground">Provider</h2>
            <div className="mt-3 flex items-center gap-3">
              {service && (
                <AppImage src={service.providerImage} alt={service.providerAlt} width={48} height={48} className="h-12 w-12 rounded-xl object-cover" />
              )}
              {!service && provider && (
                <AppImage src={provider.image} alt={provider.alt} width={48} height={48} className="h-12 w-12 rounded-xl object-cover" />
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-card-foreground">{booking.providerName}</p>
                <p className="truncate text-xs text-muted-foreground">{providerByName?.business ?? 'BookNest provider'}</p>
              </div>
            </div>
            {(service || provider) && (
              <Link href={`/providers/${provider?.id ?? service?.providerId}`} className="mt-4 block rounded-lg border border-input px-4 py-2 text-center text-sm font-semibold text-card-foreground transition-all hover:bg-muted active:scale-95">
                View provider profile
              </Link>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold text-card-foreground">Customer</h2>
            <ul className="mt-3 space-y-2 text-sm text-card-foreground">
              <li className="flex items-center gap-2"><User size={15} className="text-primary" /> {booking.customerName}</li>
              <li className="flex items-center gap-2"><Mail size={15} className="text-primary" /> {booking.customerEmail}</li>
            </ul>
            {role === 'admin' && (
              <Link href="/admin-dashboard/users" className="mt-4 block rounded-lg border border-input px-4 py-2 text-center text-sm font-semibold text-card-foreground transition-all hover:bg-muted active:scale-95">
                Find in users
              </Link>
            )}
          </section>
        </aside>
      </div>

      {isCustomerView ? (
        <>
          <CancelBookingModal
            booking={cancelOpen ? booking : null}
            onClose={() => setCancelOpen(false)}
            onConfirm={confirmCustomerCancel}
          />
          <RescheduleBookingModal
            booking={rescheduleOpen ? booking : null}
            onClose={() => setRescheduleOpen(false)}
            onConfirm={confirmReschedule}
          />
        </>
      ) : (
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this booking?"
        description="The slot is released immediately."
        footer={
          <>
            <button onClick={() => setCancelOpen(false)} className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all hover:bg-muted active:scale-95">
              Keep booking
            </button>
            <button onClick={doCancel} className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground transition-all hover:opacity-90 active:scale-95">
              Yes, cancel
            </button>
          </>
        }
      >
        <p className="text-sm text-card-foreground">
          {booking.serviceTitle} · {booking.date} at {booking.time}
        </p>
      </Modal>
      )}
    </div>
  );
}
