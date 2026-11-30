'use client';

import React, { useState } from 'react';
import { Star, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import Modal from '@/components/ui/Modal';
import type { Booking } from '@/lib/mockData';

interface ReviewModalProps {
  booking: Booking | null;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => boolean | void | Promise<boolean | void>;
}

interface ReviewValues {
  comment: string;
}

const labels = ['Terrible', 'Poor', 'Okay', 'Great', 'Outstanding'];

export default function ReviewModal({ booking, onClose, onSubmit }: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [ratingError, setRatingError] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewValues>({ defaultValues: { comment: '' } });

  const close = () => {
    setRating(0);
    setHover(0);
    setRatingError(false);
    reset();
    onClose();
  };

  const submit = async (values: ReviewValues) => {
    if (rating === 0) {
      setRatingError(true);
      return;
    }
    setBusy(true);
    try {
      const ok = await onSubmit(rating, values.comment);
      if (ok !== false) {
        setRating(0);
        setHover(0);
        reset();
      }
    } finally {
      setBusy(false);
    }
  };

  const active = hover || rating;

  return (
    <Modal
      open={booking !== null}
      onClose={close}
      title="How was your appointment?"
      description={booking ? `${booking.serviceTitle} with ${booking.providerName}` : undefined}
      footer={
        <>
          <button
            onClick={close}
            disabled={busy}
            className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            Not now
          </button>
          <button
            onClick={handleSubmit(submit)}
            disabled={busy}
            className="flex min-w-[140px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Posting…
              </>
            ) : (
              'Post review'
            )}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <div>
          <p className="mb-2 text-sm font-semibold text-card-foreground">Your rating</p>
          <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={`rate-${n}`}
                type="button"
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onMouseEnter={() => setHover(n)}
                onClick={() => {
                  setRating(n);
                  setRatingError(false);
                }}
                className="rounded p-1 transition-transform duration-150 hover:scale-110 active:scale-95"
              >
                <Star
                  size={30}
                  className={active >= n ? 'fill-accent text-accent' : 'text-input'}
                />
              </button>
            ))}
            <span className="ml-3 text-sm font-semibold text-muted-foreground">
              {active > 0 ? labels[active - 1] : 'Tap a star'}
            </span>
          </div>
          {ratingError && (
            <p className="mt-1 text-xs font-medium text-destructive">Please select a star rating</p>
          )}
        </div>
        <div>
          <label htmlFor="review-comment" className="mb-1.5 block text-sm font-semibold text-card-foreground">
            Share some details
          </label>
          <p className="mb-1.5 text-xs text-muted-foreground">
            What went well? Was the provider on time? Minimum 20 characters.
          </p>
          <textarea
            id="review-comment"
            rows={4}
            maxLength={500}
            placeholder="The session was exactly what I needed…"
            className={`w-full resize-none rounded-lg border bg-card px-3.5 py-2.5 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring ${
              errors.comment ? 'border-destructive' : 'border-input'
            }`}
            {...register('comment', {
              required: 'Please write a short review',
              minLength: { value: 20, message: 'Review must be at least 20 characters' },
            })}
          />
          {errors.comment && (
            <p className="mt-1 text-xs font-medium text-destructive">{errors.comment.message}</p>
          )}
        </div>
      </form>
    </Modal>
  );
}