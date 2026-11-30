import React from 'react';
import Link from 'next/link';
import { CalendarDays, Clock, Star, XCircle, RotateCcw, Download, CreditCard, Undo2, CalendarClock } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import Badge from '@/components/ui/Badge';
import PaymentBadge from '@/components/ui/PaymentBadge';
import type { Booking } from '@/lib/mockData';
import { hasSlotPassed } from '@/lib/mockData';
import { useStore } from '@/lib/mockStore';

interface BookingRowProps {
  booking: Booking;
  removing: boolean;
  onCancel: (b: Booking) => void;
  onReview: (b: Booking) => void;
  onReschedule?: (b: Booking) => void;
}

export default function BookingRow({ booking, removing, onCancel, onReview, onReschedule }: BookingRowProps) {
  const { reschedules } = useStore();
  const slotPassed = hasSlotPassed(booking.dateKey, booking.time);
  const canCancel = (booking.status === 'Confirmed' || booking.status === 'Pending') && !slotPassed;
  const pendingReschedule = reschedules.find((r) => r.bookingUuid === booking.uuid && r.status === 'Pending');
  const alreadyRescheduled = (booking.rescheduleCount ?? 0) >= 1;
  const canReschedule =
    !!onReschedule && (booking.status === 'Confirmed' || booking.status === 'Pending') && !slotPassed && !pendingReschedule && !alreadyRescheduled;
  const canReview = booking.status === 'Completed' && !booking.reviewed;
  const canRequestRefund =
    booking.status === 'Completed' && booking.payment === 'Paid' && (booking.refundState === 'none' || booking.refundState === 'rejected' || !booking.refundState);
  const refundLabel =
    booking.refundState === 'requested' ? 'Refund requested'
    : booking.refundState === 'pending' ? 'Refund processing'
    : booking.refundState === 'refunded' ? `Refunded $${(booking.refundAmount ?? 0).toFixed(2)}`
    : booking.refundState === 'partially_refunded' ? `Partly refunded $${(booking.refundAmount ?? 0).toFixed(2)}`
    : booking.refundState === 'rejected' ? 'Refund declined'
    : null;

  return (
    <li
      className={`flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-background p-3 transition-all duration-300 hover:border-primary/40 sm:flex-row sm:items-center ${
        removing ? 'max-h-0 scale-95 p-0 opacity-0' : 'max-h-96 opacity-100'
      }`}
    >
      <AppImage
        src={booking.image}
        alt={booking.alt}
        width={112}
        height={84}
        className="h-[84px] w-full shrink-0 rounded-lg object-cover sm:w-28"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/bookings/${booking.id}`} className="truncate text-sm font-bold text-foreground hover:text-primary hover:underline">
            {booking.serviceTitle}
          </Link>
          <Badge status={booking.status} />
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">with {booking.providerName}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={13} /> {booking.date}
          </span>
          <span className="flex items-center gap-1.5 tabular">
            <Clock size={13} /> {booking.time} · {booking.durationMin} min
          </span>
          <PaymentBadge status={booking.payment} />
          {refundLabel && (
            <span className="rounded-full bg-info/10 px-2 py-0.5 text-[11px] font-bold text-info">{refundLabel}</span>
          )}
          {pendingReschedule && (
            <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[11px] font-bold text-warning">
              Reschedule requested: {pendingReschedule.newDate}, {pendingReschedule.newTime} · awaiting provider
            </span>
          )}
          {!pendingReschedule && alreadyRescheduled && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">Rescheduled</span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
        <p className="text-lg font-extrabold text-foreground tabular">${booking.price}</p>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {booking.payment === 'Paid' && booking.receiptNo && (
            <Link
              href={`/bookings/${booking.id}/receipt`}
              className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-semibold text-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <Download size={13} /> Receipt
            </Link>
          )}
          {(booking.payment === 'Unpaid' || booking.payment === 'Failed') && canCancel && (
            <Link
              href={`/bookings/${booking.id}`}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
            >
              <CreditCard size={13} /> Pay now
            </Link>
          )}
          {canReview && (
            <button
              onClick={() => onReview(booking)}
              className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
            >
              <Star size={13} /> Write review
            </button>
          )}
          {booking.status === 'Completed' && booking.reviewed && (
            <span className="rounded-lg bg-success/10 px-2.5 py-1.5 text-xs font-semibold text-success">
              Reviewed ✓
            </span>
          )}
          {canReschedule && (
            <button
              onClick={() => onReschedule?.(booking)}
              className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-semibold text-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <CalendarClock size={13} /> Reschedule
            </button>
          )}
          {canCancel && (
            <button
              onClick={() => onCancel(booking)}
              className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-semibold text-destructive transition-all duration-150 hover:bg-destructive/10 active:scale-95"
            >
              <XCircle size={13} /> Cancel
            </button>
          )}
          {canRequestRefund && (
            <button
              onClick={() => onCancel(booking)}
              className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-semibold text-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <Undo2 size={13} /> Request refund
            </button>
          )}
          {(booking.status === 'Cancelled' || booking.status === 'Rejected' || booking.status === 'Completed') && (
            <Link
              href="/service-details"
              className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-semibold text-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <RotateCcw size={13} /> Rebook
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}