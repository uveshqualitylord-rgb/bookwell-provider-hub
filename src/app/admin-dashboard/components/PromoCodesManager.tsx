'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Tag, Trash2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Toggle from '@/components/ui/Toggle';
import Skeleton from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useStore } from '@/lib/mockStore';
import { usePromoCodes, createPromoCode, setPromoActive, deletePromoCode } from '@/lib/promoService';
import type { PromoCode } from '@/lib/promoService';

interface FormState {
  code: string;
  providerId: string;
  serviceId: string;
  percentOff: string;
  startsAt: string;
  endsAt: string;
  maxUses: string;
}

const EMPTY_FORM: FormState = { code: '', providerId: '', serviceId: '', percentOff: '10', startsAt: '', endsAt: '', maxUses: '50' };

const inputClass =
  'w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

type PromoStatus = 'Active' | 'Scheduled' | 'Expired' | 'Used up' | 'Paused';

const statusStyles: Record<PromoStatus, string> = {
  Active: 'bg-success/10 text-success',
  Scheduled: 'bg-primary/10 text-primary',
  Expired: 'bg-muted text-muted-foreground',
  'Used up': 'bg-warning/10 text-warning',
  Paused: 'bg-muted text-muted-foreground',
};

function getStatus(p: PromoCode, now: number): PromoStatus {
  if (!p.isActive) return 'Paused';
  if (p.usedCount >= p.maxUses) return 'Used up';
  if (now > new Date(p.endsAt).getTime()) return 'Expired';
  if (now < new Date(p.startsAt).getTime()) return 'Scheduled';
  return 'Active';
}

export default function PromoCodesManager() {
  const toast = useToast();
  const { providers, services } = useStore();
  const { rows, loading, error, refresh } = usePromoCodes();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
  }, [rows]);

  const providerName = useMemo(() => {
    const map = new Map<string, string>();
    providers.forEach((p) => map.set(p.uuid ?? '', p.name));
    return map;
  }, [providers]);

  const serviceTitle = useMemo(() => {
    const map = new Map<string, string>();
    services.forEach((s) => map.set(s.uuid ?? '', s.title));
    return map;
  }, [services]);

  const providerServices = useMemo(
    () => services.filter((s) => s.providerUuid === form.providerId && s.uuid),
    [services, form.providerId],
  );

  const set = (key: keyof FormState, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const changeProvider = (providerId: string) => {
    const first = services.find((s) => s.providerUuid === providerId && s.uuid);
    setForm((f) => ({ ...f, providerId, serviceId: first?.uuid ?? '' }));
  };

  const openModal = () => {
    const providerId = providers[0]?.uuid ?? '';
    const first = services.find((s) => s.providerUuid === providerId && s.uuid);
    setForm({ ...EMPTY_FORM, providerId, serviceId: first?.uuid ?? '' });
    setOpen(true);
  };

  const submit = async () => {
    const percentOff = Number(form.percentOff);
    const maxUses = Number(form.maxUses);
    if (!form.code.trim()) return toast.push('error', 'Enter a promo code');
    if (!form.providerId) return toast.push('error', 'Choose a provider');
    if (!form.serviceId) return toast.push('error', 'Choose the service this code applies to');
    if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 100) {
      return toast.push('error', 'Discount must be a whole number between 1 and 100');
    }
    if (!Number.isInteger(maxUses) || maxUses < 1) return toast.push('error', 'Maximum users must be at least 1');
    if (!form.startsAt || !form.endsAt) return toast.push('error', 'Choose a start and end date');
    const startsAt = new Date(form.startsAt);
    const endsAt = new Date(form.endsAt);
    if (endsAt <= startsAt) return toast.push('error', 'End date must be after the start date');

    setSaving(true);
    const res = await createPromoCode({
      code: form.code,
      providerId: form.providerId,
      serviceId: form.serviceId,
      percentOff,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      maxUses,
    });
    setSaving(false);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not create the promo code');
      return;
    }
    toast.push('success', `Promo code ${form.code.trim().toUpperCase()} created`);
    setOpen(false);
    await refresh();
  };

  const toggle = async (p: PromoCode, active: boolean) => {
    const res = await setPromoActive(p.id, active);
    if (!res.ok) return toast.push('error', res.reason ?? 'Could not update the promo code');
    toast.push('info', active ? `${p.code} resumed` : `${p.code} paused`);
    await refresh();
  };

  const remove = async (p: PromoCode) => {
    const res = await deletePromoCode(p.id);
    if (!res.ok) return toast.push('error', res.reason ?? 'Could not delete the promo code');
    toast.push('info', `${p.code} deleted`);
    await refresh();
  };

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">Promo codes</h2>
          <p className="text-xs text-muted-foreground">
            Only admins can create codes. Each code gives customers a percentage off one service&apos;s set price.
          </p>
        </div>
        <button
          onClick={openModal}
          data-testid="create-promo-button"
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
        >
          <Plus size={15} /> New promo code
        </button>
      </div>

      {error && <p className="border-b border-border bg-destructive/5 px-5 py-3 text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="space-y-3 p-5">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : rows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={<Tag size={24} />}
            title="No promo codes yet"
            description="Create a code for a provider with a discount, a valid period and a maximum number of users."
          />
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((p) => {
            const status = now === null ? 'Active' : getStatus(p, now);
            return (
              <li key={p.id} data-testid="promo-row" className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-sm font-bold text-card-foreground">
                      {p.code}
                    </span>
                    <span className="text-sm font-bold text-primary tabular">{p.percentOff}% off</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyles[status]}`}>
                      {status}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {providerName.get(p.providerId) ?? 'Provider'} ·{' '}
                    {p.serviceId ? serviceTitle.get(p.serviceId) ?? 'Service' : 'All services'} · {fmtDate(p.startsAt)} →{' '}
                    {fmtDate(p.endsAt)} UTC
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-card-foreground tabular">
                    {p.usedCount} / {p.maxUses}
                  </p>
                  <p className="text-xs text-muted-foreground">users</p>
                </div>
                <Toggle checked={p.isActive} onChange={(v) => toggle(p, v)} label={`Toggle ${p.code}`} />
                <button
                  onClick={() => remove(p)}
                  aria-label={`Delete ${p.code}`}
                  className="rounded-lg border border-input p-2 text-destructive transition-all duration-150 hover:bg-destructive/10 active:scale-95"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create promo code"
        description="Set the provider, discount, valid period and how many users can use it."
        footer={
          <>
            <button
              onClick={() => setOpen(false)}
              disabled={saving}
              className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all hover:bg-muted active:scale-95 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={saving}
              data-testid="save-promo-button"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-60"
            >
              {saving ? 'Creating…' : 'Create code'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="promo-code" className="mb-1.5 block text-sm font-semibold text-card-foreground">
              Code
            </label>
            <input
              id="promo-code"
              value={form.code}
              onChange={(e) => set('code', e.target.value.toUpperCase())}
              maxLength={24}
              placeholder="e.g. WELCOME20"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="promo-provider" className="mb-1.5 block text-sm font-semibold text-card-foreground">
              Provider
            </label>
            <select
              id="promo-provider"
              value={form.providerId}
              onChange={(e) => changeProvider(e.target.value)}
              className={inputClass}
            >
              {providers.map((p) => (
                <option key={p.uuid} value={p.uuid}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="promo-service" className="mb-1.5 block text-sm font-semibold text-card-foreground">
              Service
            </label>
            <select
              id="promo-service"
              data-testid="promo-service-select"
              value={form.serviceId}
              onChange={(e) => set('serviceId', e.target.value)}
              disabled={providerServices.length === 0}
              className={inputClass}
            >
              {providerServices.length === 0 && <option value="">No services for this provider</option>}
              {providerServices.map((s) => (
                <option key={s.uuid} value={s.uuid}>
                  {s.title} — ${s.price.toFixed(2)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted-foreground">The code works only for this service.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="promo-percent" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                Discount (% of set price)
              </label>
              <input
                id="promo-percent"
                type="number"
                min={1}
                max={100}
                value={form.percentOff}
                onChange={(e) => set('percentOff', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="promo-max" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                Maximum users
              </label>
              <input
                id="promo-max"
                type="number"
                min={1}
                value={form.maxUses}
                onChange={(e) => set('maxUses', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="promo-start" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                Valid from
              </label>
              <input
                id="promo-start"
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => set('startsAt', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="promo-end" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                Valid until
              </label>
              <input
                id="promo-end"
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => set('endsAt', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </div>
      </Modal>
    </section>
  );
}
