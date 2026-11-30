import React from 'react';
import { Check, X } from 'lucide-react';

const included = [
  'Pre-session 5-minute consultation',
  'Warm towels and organic massage oil',
  'Targeted trigger-point release',
  'Post-session stretching guide by email',
];

const notIncluded = [
  'Cupping or hot-stone add-ons (+$20)',
  'Travel to your location',
  'Insurance billing',
];

export default function WhatsIncluded() {
  return (
    <section className="grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-bold text-card-foreground">What&apos;s included</h2>
        <ul className="mt-3 space-y-2.5">
          {included?.map((i) => (
            <li key={`inc-${i}`} className="flex items-start gap-2.5 text-sm text-card-foreground">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                <Check size={13} />
              </span>
              {i}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-bold text-card-foreground">Not included</h2>
        <ul className="mt-3 space-y-2.5">
          {notIncluded?.map((i) => (
            <li key={`exc-${i}`} className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <X size={13} />
              </span>
              {i}
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
          Free cancellation up to 24 hours before your appointment.
        </p>
      </div>
    </section>
  );
}