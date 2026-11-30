'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, Receipt } from 'lucide-react';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import PaymentBadge from '@/components/ui/PaymentBadge';
import { useStore } from '@/lib/mockStore';

export default function ReceiptView() {
  const params = useParams<{ id: string }>();
  const { bookings, ready } = useStore();
  const booking = bookings.find((b) => b.id === params?.id);

  if (!ready) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!booking || booking.payment === 'Unpaid' || booking.payment === 'Failed' || booking.payment === 'Pay at venue') {
    return (
      <EmptyState
        icon={<Receipt size={24} />}
        title="No receipt available"
        description="A receipt is generated once a booking has been paid through checkout."
      />
    );
  }

  const fee = booking.bookingFee ?? 0;
  const discount = booking.discountAmount ?? 0;
  const total = booking.amountPaid ?? Math.max(booking.price - discount, 0) + fee;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/bookings/${booking.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft size={16} /> Back to booking
        </Link>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-all hover:opacity-90 active:scale-95"
        >
          <Download size={15} /> Download / print PDF
        </button>
      </div>

      <article
        id="receipt"
        className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-sm print:max-w-full print:border-0 print:shadow-none"
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-xl font-extrabold text-primary">BookNest</p>
            <p className="text-xs text-muted-foreground">Payment receipt</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-bold">{booking.receiptNo ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{booking.paidAt ?? ''}</p>
            <div className="mt-1.5">
              <PaymentBadge status={booking.payment} />
            </div>
          </div>
        </header>

        <section className="grid gap-6 border-b border-border py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Billed to</p>
            <p className="mt-1 text-sm font-bold">{booking.customerName}</p>
            <p className="text-sm text-muted-foreground">{booking.customerEmail}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Provider</p>
            <p className="mt-1 text-sm font-bold">{booking.providerName}</p>
            <p className="text-sm text-muted-foreground">Booking {booking.id}</p>
          </div>
        </section>

        <section className="py-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-2 font-semibold">Description</th>
                <th className="pb-2 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border">
                <td className="py-3">
                  <p className="font-semibold">{booking.serviceTitle}</p>
                  <p className="text-xs text-muted-foreground">
                    {booking.date} · {booking.time} · {booking.durationMin} min
                  </p>
                </td>
                <td className="py-3 text-right tabular">${booking.price.toFixed(2)}</td>
              </tr>
              {discount > 0 && (
                <tr className="border-b border-border">
                  <td className="py-3 text-success">Promo code {booking.promoCode}</td>
                  <td className="py-3 text-right text-success tabular">-${discount.toFixed(2)}</td>
                </tr>
              )}
              {fee > 0 && (
                <tr className="border-b border-border">
                  <td className="py-3 text-muted-foreground">Booking fee</td>
                  <td className="py-3 text-right tabular">${fee.toFixed(2)}</td>
                </tr>
              )}
              <tr>
                <td className="pt-4 font-bold">{booking.payment === 'Refunded' ? 'Total (refunded)' : 'Total paid'}</td>
                <td className="pt-4 text-right text-lg font-extrabold tabular">${total.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <footer className="border-t border-border pt-4 text-xs text-muted-foreground">
          Paid by card via Stripe. Thank you for booking with BookNest.
        </footer>
      </article>
    </div>
  );
}
