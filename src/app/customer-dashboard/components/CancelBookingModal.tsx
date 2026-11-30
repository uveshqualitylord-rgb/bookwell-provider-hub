'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Info } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import type { Booking } from '@/lib/mockData';
import { CANCEL_REASONS, REFUND_REASONS } from '@/lib/mockData';
import { previewCancellation } from '@/lib/mockStore';

interface CancelBookingModalProps {
  booking: Booking | null;
  onClose: () => void;
  onConfirm: (reasonCategory: string, reasonDetail: string) => void | Promise<void>;
}

export default function CancelBookingModal({ booking, onClose, onConfirm }: CancelBookingModalProps) {
  const isRefundRequest = booking?.status === 'Completed';
  const reasons = isRefundRequest ? REFUND_REASONS : CANCEL_REASONS;
  const [reason, setReason] = useState(reasons[0] ?? 'Other');
  const [detail, setDetail] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ percent: number; paid: number; amount: number } | null>(null);

  useEffect(() => {
    setReason(reasons[0] ?? 'Other');
    setDetail('');
    setPreview(null);
    const bookingUuid = booking?.uuid;
    if (!bookingUuid || isRefundRequest || booking.payment !== 'Paid') return;
    let alive = true;
    previewCancellation(bookingUuid).then((p) => {
      if (alive && p.ok) setPreview({ percent: p.percent, paid: p.paid, amount: p.amount });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking?.uuid, isRefundRequest]);

  const needsDetail = reason === 'Other';
  const detailMissing = needsDetail && detail.trim().length < 3;

  const submit = async () => {
    if (detailMissing) return;
    setBusy(true);
    try {
      await onConfirm(reason, detail.trim());
    } finally {
      setBusy(false);
    }
  };

  const paidAmount = booking?.amountPaid ?? 0;

  return (
    <Modal
      open={booking !== null}
      onClose={onClose}
      title={isRefundRequest ? 'Request a refund' : 'Cancel this appointment?'}
      description={booking ? `${booking.serviceTitle} · ${booking.date}, ${booking.time}` : undefined}
      footer={
        <>
          <button
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            {isRefundRequest ? 'Close' : 'Keep appointment'}
          </button>
          <button
            onClick={submit}
            disabled={busy || detailMissing}
            className={`flex min-w-[160px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70 ${
              isRefundRequest ? 'bg-primary text-primary-foreground' : 'bg-destructive text-destructive-foreground'
            }`}
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" /> {isRefundRequest ? 'Sending…' : 'Cancelling…'}
              </>
            ) : isRefundRequest ? (
              'Send refund request'
            ) : (
              'Cancel booking'
            )}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {isRefundRequest ? (
          <div className="flex gap-3 rounded-xl border border-info/30 bg-info/10 p-3.5">
            <Info size={18} className="mt-0.5 shrink-0 text-info" />
            <p className="text-sm text-card-foreground">
              Refunds for completed appointments need admin approval. The admin may ask the provider for their side before deciding. If approved, you get back what you paid
              {paidAmount > 0 ? <> (<span className="font-bold tabular">${paidAmount.toFixed(2)}</span>)</> : null} to your original payment method.
            </p>
          </div>
        ) : (
          <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning/10 p-3.5">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warning" />
            <div className="text-sm text-card-foreground">
              <p>This frees the slot for other customers and cannot be undone.</p>
              {booking?.payment === 'Paid' ? (
                preview ? (
                  <p className="mt-1">
                    {preview.percent === 0 ? (
                      <>The appointment is less than 2 hours away, so <span className="font-bold">no refund</span> applies.</>
                    ) : (
                      <>
                        You will be refunded <span className="font-bold tabular">${preview.amount.toFixed(2)}</span> ({preview.percent}% of the ${preview.paid.toFixed(2)} you paid) within 5–10 business days.
                      </>
                    )}
                  </p>
                ) : (
                  <p className="mt-1 text-muted-foreground">Calculating your refund…</p>
                )
              ) : (
                <p className="mt-1">You have not paid for this booking, so there is nothing to refund.</p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Policy: full refund more than 24 hours before, 50% between 2 and 24 hours, none within 2 hours. Promo discounts are not refunded.
              </p>
            </div>
          </div>
        )}
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-card-foreground">
            {isRefundRequest ? 'What problem did you face?' : 'Why are you cancelling?'}
          </legend>
          <div className="space-y-1.5">
            {reasons.map((r) => (
              <label
                key={`reason-${r}`}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-all duration-150 ${
                  reason === r
                    ? 'border-primary bg-primary/5 font-semibold text-primary' :'border-input text-card-foreground hover:bg-muted'
                }`}
              >
                <input
                  type="radio"
                  name="cancel-reason"
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="accent-primary"
                />
                {r}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="cancel-detail" className="mb-1.5 block text-sm font-semibold text-card-foreground">
            {needsDetail ? 'Tell us more' : 'Anything else you want to add? (optional)'}
          </label>
          <textarea
            id="cancel-detail"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder={isRefundRequest ? 'Describe what went wrong…' : 'Add details…'}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {detailMissing && <p className="mt-1 text-xs text-destructive">Please describe the reason.</p>}
        </div>
      </div>
    </Modal>
  );
}