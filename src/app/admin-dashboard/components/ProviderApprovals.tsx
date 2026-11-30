'use client';

import React from 'react';
import { ShieldCheck, Check, X, FileCheck2 } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import type { AdminUser } from '@/lib/mockData';
import { useStore } from '@/lib/mockStore';

interface ProviderApprovalsProps {
  pending: AdminUser[];
  loading: boolean;
  onDecide: (id: string, approve: boolean) => void | Promise<void>;
}

export default function ProviderApprovals({ pending, loading, onDecide }: ProviderApprovalsProps) {
  const { providers } = useStore();

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-card-foreground">
            <ShieldCheck size={17} className="text-warning" /> Provider approvals
          </h2>
          <p className="text-xs text-muted-foreground">Verify credentials before going live</p>
        </div>
        <span className="rounded-full bg-warning/10 px-2.5 py-1 text-xs font-bold text-warning tabular">
          {pending.length} waiting
        </span>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={`pa-${i + 1}`} className="h-32" />
            ))}
          </div>
        ) : pending.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck size={26} />}
            title="No provider applications waiting"
            description="New provider sign-ups with licenses and insurance documents appear here for manual review."
          />
        ) : (
          <ul className="space-y-3">
            {pending.map((p) => {
              const prov = providers.find((x) => x.userId === p.id);
              const d = {
                category: prov?.categories?.[0] || 'Not specified',
                docs: prov?.business ? `Business: ${prov.business}` : 'Documents not uploaded',
                note: `Applied ${p.joined}${prov?.location ? ` · ${prov.location}` : ''}`,
              };
              return (
                <li key={p.id} className="rounded-xl border border-border bg-background p-4 animate-fade-in">
                  <div className="flex items-start gap-3">
                    <AppImage
                      src={p.avatar}
                      alt={p.alt}
                      width={44}
                      height={44}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-foreground">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{p.email}</p>
                      {d && (
                        <>
                          <p className="mt-2 text-xs font-semibold text-foreground">{d.category}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <FileCheck2 size={13} className="text-success" /> {d.docs}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{d.note}</p>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      onClick={() => onDecide(p.id, false)}
                      className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-bold text-destructive transition-all duration-150 hover:bg-destructive/10 active:scale-95"
                    >
                      <X size={14} /> Decline
                    </button>
                    <button
                      onClick={() => onDecide(p.id, true)}
                      className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
                    >
                      <Check size={14} /> Approve provider
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}