'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Clock, Loader2, CheckCircle2, MapPin } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import type { Service } from '@/lib/mockData';

interface BookingConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (note: string) => Promise<void>;
  service: Service;
  providerName: string;
  dayLabel: string;
  slot: string | null;
  total: number;
  bookingRef: string | null;
}

export default function BookingConfirmModal({
  open,
  onClose,
  onConfirm,
  service,
  providerName,
  dayLabel,
  slot,
  total,
  bookingRef,
}: BookingConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [note, setNote] = useState('');

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm(note.trim());
    } finally {
      setSubmitting(false);
    }
  };

  if (bookingRef) {
    return (
      <Modal open={open} onClose={onClose} title="Booking created">
        <div className="flex flex-col items-center py-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 size={30} />
          </span>
          <h3 className="mt-4 text-lg font-bold text-card-foreground">Payment still needed</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Your slot is held, but checkout did not open. Complete payment from your booking page to finalize it.
          </p>
          <p className="mt-4 rounded-lg bg-muted px-3 py-1.5 font-mono text-xs font-semibold text-card-foreground">
            Ref {bookingRef}
          </p>
          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
            <Link
              href={`/bookings/${bookingRef}`}
              className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
            >
              View booking details
            </Link>
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-input px-4 py-2.5 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              Keep browsing
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Confirm your appointment"
      description="Review the details, then pay securely with Stripe to finalize your booking."
      footer={
        <>
          <button
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            Back
          </button>
          <button
            onClick={handleConfirm}
            disabled={submitting}
            className="flex min-w-[170px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Redirecting to payment…
              </>
            ) : (
              <>Pay ${total.toFixed(2)} &amp; book</>
            )}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-muted/40 p-4">
          <p className="text-sm font-bold text-card-foreground">{service.title}</p>
          <p className="text-sm text-muted-foreground">with {providerName}</p>
          <ul className="mt-3 space-y-1.5 text-sm text-card-foreground">
            <li className="flex items-center gap-2">
              <CalendarDays size={15} className="text-primary" /> {dayLabel}
            </li>
            <li className="flex items-center gap-2">
              <Clock size={15} className="text-primary" /> {slot} · {service.durationMin} minutes
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={15} className="text-primary" /> {service.location} · address shared after confirmation
            </li>
          </ul>
        </div>

        <div>
          <label htmlFor="booking-note" className="mb-1.5 block text-sm font-semibold text-card-foreground">
            Note for your provider <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <p className="mb-1.5 text-xs text-muted-foreground">
            Injuries, preferences, or access instructions help your provider prepare.
          </p>
          <textarea
            id="booking-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={280}
            placeholder="e.g. Tight right shoulder after a long flight."
            className="w-full resize-none rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <p className="mt-1 text-right text-[11px] text-muted-foreground tabular">{note.length}/280</p>
        </div>
      </div>
    </Modal>
  );
}