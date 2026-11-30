'use client';

import React, { useState } from 'react';
import { MessageSquareWarning, Loader2 } from 'lucide-react';
import { useStore, providerRespondToCase } from '@/lib/mockStore';
import { useToast } from '@/components/ui/Toast';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import type { BookingCase } from '@/lib/mockData';

function ComplaintCard({ c }: { c: BookingCase }) {
  const toast = useToast();
  const [opinion, setOpinion] = useState(c.providerOpinion);
  const [busy, setBusy] = useState(false);
  const canRespond = c.status === 'With Provider' || c.status === 'Provider Responded';

  const submit = async () => {
    if (opinion.trim().length < 3) return;
    setBusy(true);
    const res = await providerRespondToCase(c.id, opinion);
    setBusy(false);
    if (res.ok) toast.push('success', 'Your opinion was sent to the admin');
    else toast.push('error', res.reason === 'already_decided' ? 'The admin has already decided this case' : res.reason ?? 'Could not send your opinion');
  };

  return (
    <li className="rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">{c.bookingCode}</p>
          <p className="mt-0.5 text-sm font-bold text-foreground">{c.serviceTitle}</p>
          <p className="text-xs text-muted-foreground">Customer: {c.customerName}</p>
        </div>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">{c.status}</span>
      </div>

      <div className="mt-3 rounded-lg bg-muted/60 p-3 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Problem reported</p>
        <p className="mt-1 font-semibold text-card-foreground">{c.reasonCategory}</p>
        {c.reasonDetail && <p className="mt-0.5 text-card-foreground">{c.reasonDetail}</p>}
      </div>

      {c.adminNote && (
        <div className="mt-2 rounded-lg border border-info/30 bg-info/10 p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-info">Note from admin</p>
          <p className="mt-1 text-card-foreground">{c.adminNote}</p>
        </div>
      )}

      <div className="mt-3 space-y-2">
        <label htmlFor={`op-${c.id}`} className="block text-xs font-semibold text-muted-foreground">
          Your opinion
        </label>
        <textarea
          id={`op-${c.id}`}
          value={opinion}
          onChange={(e) => setOpinion(e.target.value)}
          disabled={!canRespond}
          rows={3}
          maxLength={1000}
          placeholder="Share your side of what happened…"
          className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        />
        {canRespond ? (
          <button
            onClick={submit}
            disabled={busy || opinion.trim().length < 3}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy && <Loader2 size={13} className="animate-spin" />}
            {c.providerRespondedAt ? 'Update my opinion' : 'Send my opinion'}
          </button>
        ) : (
          <p className="text-xs text-muted-foreground">The admin has decided this case, so it is now closed.</p>
        )}
      </div>
    </li>
  );
}

export default function ProviderComplaints() {
  const { cases, ready } = useStore();
  if (!ready) return <Skeleton className="h-48" />;
  const mine = cases.filter((c) => c.forwardedAt);
  if (mine.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquareWarning size={24} />}
        title="No complaints"
        description="When the admin sends you a customer complaint, you can add your opinion here."
      />
    );
  }
  return (
    <ul className="space-y-3">
      {mine.map((c) => (
        <ComplaintCard key={c.id} c={c} />
      ))}
    </ul>
  );
}
