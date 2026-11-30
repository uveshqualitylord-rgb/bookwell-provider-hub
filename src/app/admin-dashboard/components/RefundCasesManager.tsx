'use client';

import React, { useMemo, useState } from 'react';
import { Send, CheckCircle2, XCircle, Loader2, ShieldQuestion } from 'lucide-react';
import { useStore, forwardCaseToProvider } from '@/lib/mockStore';
import { useBookNestPayments } from '@/lib/payments-actions';
import { useToast } from '@/components/ui/Toast';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import type { BookingCase, CaseStatus } from '@/lib/mockData';

const statusStyle: Record<CaseStatus, string> = {
  'Pending Review': 'bg-warning/10 text-warning',
  'With Provider': 'bg-info/10 text-info',
  'Provider Responded': 'bg-primary/10 text-primary',
  Approved: 'bg-success/10 text-success',
  Rejected: 'bg-destructive/10 text-destructive',
  Refunded: 'bg-success/10 text-success',
  Closed: 'bg-muted text-muted-foreground',
};

type Filter = 'open' | 'all';

function CaseCard({ c }: { c: BookingCase }) {
  const toast = useToast();
  const { decideRefund } = useBookNestPayments();
  const [note, setNote] = useState(c.adminNote);
  const [busy, setBusy] = useState<'forward' | 'approve' | 'reject' | null>(null);
  const open = c.status === 'Pending Review' || c.status === 'With Provider' || c.status === 'Provider Responded';

  const forward = async () => {
    setBusy('forward');
    const res = await forwardCaseToProvider(c.id, note);
    setBusy(null);
    if (res.ok) toast.push('success', `Complaint for ${c.bookingCode} sent to ${c.providerName}`);
    else toast.push('error', res.reason ?? 'Could not send to the provider');
  };

  const decide = async (approve: boolean) => {
    setBusy(approve ? 'approve' : 'reject');
    const res = await decideRefund(c.id, approve, note);
    setBusy(null);
    if (res.ok) {
      const refundAmount = 'refunded' in res ? res.refunded : c.refundAmount;
      toast.push(approve ? 'success' : 'info', approve ? `Refund of $${refundAmount.toFixed(2)} issued for ${c.bookingCode}` : `Refund request for ${c.bookingCode} declined`);
    } else {
      toast.push('error', res.reason ?? 'Could not save your decision');
    }
  };

  return (
    <li className="rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">{c.bookingCode}</p>
          <p className="mt-0.5 text-sm font-bold text-foreground">{c.serviceTitle}</p>
          <p className="text-xs text-muted-foreground">
            {c.customerName} → {c.providerName}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[c.status]}`}>{c.status}</span>
          <span className="text-xs font-semibold text-muted-foreground tabular">
            {c.kind === 'refund_request' ? 'Refund request' : 'Cancellation'} · ${c.refundAmount.toFixed(2)} ({c.refundPercent}%)
          </span>
        </div>
      </div>

      <div className="mt-3 rounded-lg bg-muted/60 p-3 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer&apos;s problem</p>
        <p className="mt-1 font-semibold text-card-foreground">{c.reasonCategory}</p>
        {c.reasonDetail && <p className="mt-0.5 text-card-foreground">{c.reasonDetail}</p>}
      </div>

      {c.providerOpinion && (
        <div className="mt-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Provider&apos;s opinion</p>
          <p className="mt-1 text-card-foreground">{c.providerOpinion}</p>
        </div>
      )}

      {open && c.kind === 'refund_request' && (
        <div className="mt-3 space-y-2">
          <label htmlFor={`note-${c.id}`} className="block text-xs font-semibold text-muted-foreground">
            Note (shared with the provider when you send it on)
          </label>
          <textarea
            id={`note-${c.id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={500}
            className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="Add context or a question for the provider…"
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={forward}
              disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-2 text-xs font-bold text-foreground transition-all hover:bg-muted active:scale-95 disabled:opacity-60"
            >
              {busy === 'forward' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              {c.forwardedAt ? 'Re-send to provider' : 'Send to provider'}
            </button>
            <button
              onClick={() => decide(true)}
              disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-lg bg-success px-3 py-2 text-xs font-bold text-white transition-all hover:opacity-90 active:scale-95 disabled:opacity-60"
            >
              {busy === 'approve' ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
              Approve &amp; refund ${c.refundAmount.toFixed(2)}
            </button>
            <button
              onClick={() => decide(false)}
              disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-2 text-xs font-bold text-destructive transition-all hover:bg-destructive/10 active:scale-95 disabled:opacity-60"
            >
              {busy === 'reject' ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
              Decline
            </button>
          </div>
        </div>
      )}

      {c.adminNote && !open && (
        <p className="mt-2 text-xs text-muted-foreground">Admin note: {c.adminNote}</p>
      )}
    </li>
  );
}

export default function RefundCasesManager() {
  const { cases, ready } = useStore();
  const [filter, setFilter] = useState<Filter>('open');

  const shown = useMemo(
    () =>
      cases.filter((c) =>
        filter === 'all' ? true : c.status === 'Pending Review' || c.status === 'With Provider' || c.status === 'Provider Responded'
      ),
    [cases, filter]
  );

  if (!ready) return <Skeleton className="h-48" />;

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg border border-input bg-card p-1">
        {(['open', 'all'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-md px-3 py-1.5 text-xs font-bold capitalize transition-all ${
              filter === f ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {f === 'open' ? 'Needs action' : 'All cases'}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState
          icon={<ShieldQuestion size={24} />}
          title="No refund cases"
          description="Refund requests and cancellations with the customer's reason appear here."
        />
      ) : (
        <ul className="space-y-3">
          {shown.map((c) => (
            <CaseCard key={c.id} c={c} />
          ))}
        </ul>
      )}
    </div>
  );
}
