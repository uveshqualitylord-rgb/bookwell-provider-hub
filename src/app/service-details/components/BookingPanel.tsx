'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Lock, ShieldCheck } from 'lucide-react';
import type { Service, BookingDay } from '@/lib/mockData';
import { timeSlots, buildBookingDays, hasSlotPassed } from '@/lib/mockData';
import { useStore, createBooking, getProvider, getProvidersForCategory } from '@/lib/mockStore';
import { useBookNestPayments } from '@/lib/payments-actions';
import { useAuth } from '@/contexts/AuthContext';
import DateStrip from '@/app/service-details/components/DateStrip';
import SlotGrid from '@/app/service-details/components/SlotGrid';
import ProviderPicker from '@/app/service-details/components/ProviderPicker';
import BookingConfirmModal from '@/app/service-details/components/BookingConfirmModal';
import { ToastProvider, useToast } from '@/components/ui/Toast';
import { validatePromoCode } from '@/lib/promoService';
import type { PromoPreview } from '@/lib/promoService';

function parseSlotMinutes(slot: string): number {
  const [time = '00:00', ap = 'AM'] = slot.split(' ');
  const parts = time.split(':').map(Number);
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  const hh = (h % 12) + (ap === 'PM' ? 12 : 0);
  return hh * 60 + m;
}

function toMinutes(hhmm: string): number {
  const parts = hhmm.split(':').map(Number);
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  return h * 60 + (m || 0);
}

function PanelInner({ service }: { service: Service }) {
  const toast = useToast();
  const store = useStore();
  const { user, profile } = useAuth();
  const { startCheckout } = useBookNestPayments();

  const [days, setDays] = useState<BookingDay[]>([]);

  useEffect(() => {
    setDays(buildBookingDays(7));
  }, []);

  const providerOptions = useMemo(() => {
    const list = [...getProvidersForCategory(service.category)];
    const own = getProvider(service.providerId);
    if (own && !list.some((p) => p.id === own.id)) list.unshift(own);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service.category, service.providerId, store.providers]);

  const [providerId, setProviderId] = useState(service.providerId);
  const [dayKey, setDayKey] = useState<string>('');
  const [slot, setSlot] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [bookedRef, setBookedRef] = useState<string | null>(null);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<PromoPreview | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoChecking, setPromoChecking] = useState(false);

  useEffect(() => {
    const firstDay = days[0];
    if (firstDay && !dayKey) setDayKey(firstDay.key);
  }, [days, dayKey]);

  const provider = getProvider(providerId) ?? providerOptions[0];
  const day = days.find((d) => d.key === dayKey) ?? days[0];

  const slotStates = useMemo(() => {
    if (!day) return timeSlots.map((t) => ({ time: t, state: 'unavailable' as const }));
    const takenSet = new Set(
      store.reservations
        .filter((r) => r.providerId === providerId && r.dateKey === dayKey)
        .map((r) => r.time)
    );
    const rules = store.availability[providerId] ?? [];
    const rule = rules.find((r) => r.dayOfWeek === day.dow);
    const worksToday = rule ? rule.enabled : provider?.workDays.includes(day.dow) ?? true;
    const startMin = rule ? toMinutes(rule.start) : 0;
    const endMin = rule ? toMinutes(rule.end) : 24 * 60;
    return timeSlots.map((t) => {
      const m = parseSlotMinutes(t);
      let state: 'open' | 'booked' | 'unavailable' | 'past' = 'open';
      if (hasSlotPassed(day.key, t)) state = 'past';
      else if (!worksToday || m < startMin || m >= endMin) state = 'unavailable';
      else if (takenSet.has(t)) state = 'booked';
      return { time: t, state };
    });
  }, [store.reservations, store.availability, providerId, dayKey, provider, day, days]);

  const openCount = slotStates.filter((s) => s.state === 'open').length;

  const selectProvider = (id: string) => {
    setProviderId(id);
    setSlot(null);
    setPromo(null);
    setPromoError(null);
  };

  const selectDay = (key: string) => {
    setDayKey(key);
    setSlot(null);
  };

  const selectedStillOpen = slot ? slotStates.find((s) => s.time === slot)?.state === 'open' : false;
  const activeSlot = selectedStillOpen ? slot : null;

  const serviceFee = 4;
  const discount = promo?.ok ? promo.discountAmount ?? 0 : 0;
  const total = Math.max(service.price - discount, 0) + serviceFee;
  const canBook = !!user && profile?.role === 'customer' && profile.status === 'Active';

  const applyPromo = async () => {
    const code = promoInput.trim();
    if (!code) return;
    const serviceUuid = service.uuid ?? service.id;
    setPromoChecking(true);
    setPromoError(null);
    const res = await validatePromoCode(code, serviceUuid, provider?.uuid);
    setPromoChecking(false);
    if (!res.ok) {
      setPromo(null);
      setPromoError(res.reason ?? 'This promo code is not valid.');
      return;
    }
    setPromo(res);
    toast.push('success', `${res.code} applied — ${res.percentOff}% off`);
  };

  const removePromo = () => {
    setPromo(null);
    setPromoError(null);
    setPromoInput('');
  };

  const confirm = async (note: string) => {
    if (!activeSlot || !provider || !day) {
      toast.push('error', 'That slot is no longer available. Please pick another time.');
      setModalOpen(false);
      setSlot(null);
      return;
    }
    const res = await createBooking({
      serviceId: service.id,
      providerId: provider.id,
      dateKey: day.key,
      time: activeSlot,
      note,
      ...(promo?.ok ? { promoCode: promo.code } : {}),
    });
    if (!res.ok) {
      if (res.reason === 'slot_taken') {
        toast.push('error', `${activeSlot} with ${provider.name} was just taken. Please pick another time.`);
      } else if (res.reason === 'not_authenticated') {
        toast.push('error', 'Please sign in to book an appointment.');
      } else {
        toast.push('error', res.reason ?? 'Could not create the booking. Please try again.');
      }
      setModalOpen(false);
      setSlot(null);
      return;
    }
    setBookedRef(res.code ?? null);
    if (!res.id) {
      toast.push('success', `Request sent for ${day.label} at ${activeSlot}`);
      return;
    }
    const checkout = await startCheckout(res.id);
    if (checkout.ok && checkout.url) {
      window.location.href = checkout.url;
      return;
    }
    toast.push('error', checkout.reason ?? 'Could not open checkout. You can pay from your booking page.');
  };

  const closeModal = () => {
    setModalOpen(false);
    if (bookedRef) {
      setBookedRef(null);
      setSlot(null);
    }
  };

  return (
    <aside className="xl:sticky xl:top-24 xl:self-start">
      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex items-end justify-between border-b border-border p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">From</p>
            <p className="text-3xl font-extrabold text-card-foreground tabular">
              ${service.price}
              <span className="text-sm font-medium text-muted-foreground"> / session</span>
            </p>
          </div>
          <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">
            {openCount} open this day
          </span>
        </div>

        <div className="space-y-5 p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-card-foreground">1. Choose a provider</p>
              <p className="text-xs text-muted-foreground">{providerOptions.length} available</p>
            </div>
            <ProviderPicker providers={providerOptions} selectedId={providerId} onSelect={selectProvider} />
          </div>

          <div>
            <p className="mb-2 text-sm font-bold text-card-foreground">2. Choose a date</p>
            <DateStrip days={days} selected={dayKey} onSelect={selectDay} />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-card-foreground">3. Pick a time</p>
              <p className="text-xs text-muted-foreground">Local time</p>
            </div>
            <SlotGrid
              slots={slotStates}
              selected={activeSlot}
              onSelect={setSlot}
              providerFirstName={provider?.name.split(' ')[0] ?? 'This provider'}
            />
          </div>

          <div className="rounded-xl bg-muted/60 p-4 text-sm">
            <div className="flex justify-between text-card-foreground">
              <span className="truncate pr-3">{service.title} × 1</span>
              <span className="tabular">${service.price.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="mt-1.5 flex justify-between text-success">
                <span>Promo {promo?.code} ({promo?.percentOff}% off)</span>
                <span className="tabular">-${discount.toFixed(2)}</span>
              </div>
            )}
            <div className="mt-1.5 flex justify-between text-muted-foreground">
              <span>Booking fee</span>
              <span className="tabular">${serviceFee.toFixed(2)}</span>
            </div>
            <div className="mt-3 flex justify-between border-t border-border pt-3 font-bold text-card-foreground">
              <span>Total</span>
              <span className="tabular">${total.toFixed(2)}</span>
            </div>
          </div>

          {canBook && (
            <div>
              <label htmlFor="promo-input" className="mb-1.5 block text-sm font-bold text-card-foreground">
                Promo code
              </label>
              {promo?.ok ? (
                <div className="flex items-center justify-between rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm">
                  <span className="font-mono font-bold text-success">{promo.code}</span>
                  <button
                    onClick={removePromo}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="promo-input"
                    data-testid="promo-input"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      setPromoError(null);
                    }}
                    placeholder="Enter code"
                    className="min-w-0 flex-1 rounded-lg border border-input bg-card px-3 py-2 font-mono text-sm text-card-foreground placeholder:font-sans placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button
                    onClick={applyPromo}
                    disabled={promoChecking || !promoInput.trim()}
                    data-testid="apply-promo-button"
                    className="rounded-lg border border-input px-3.5 py-2 text-sm font-bold text-card-foreground transition-all hover:bg-muted active:scale-95 disabled:opacity-50"
                  >
                    {promoChecking ? 'Checking…' : 'Apply'}
                  </button>
                </div>
              )}
              {promoError && <p className="mt-1.5 text-xs font-medium text-destructive">{promoError}</p>}
            </div>
          )}

          {!user ? (
            <Link
              href="/sign-up-login-screen"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              <CalendarCheck size={17} /> Sign in to book
            </Link>
          ) : !canBook ? (
            <p className="rounded-xl bg-muted px-4 py-3 text-center text-sm font-medium text-muted-foreground">
              Only customer accounts can book appointments.
            </p>
          ) : (
            <button
              disabled={!activeSlot}
              onClick={() => setModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-bold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarCheck size={17} />
              {activeSlot && day
                ? `Book ${provider?.name.split(' ')[0]} · ${day.weekday} ${day.day} at ${activeSlot}`
                : 'Select a time to continue'}
            </button>
          )}

          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-success" /> Free cancellation up to 24h before
            </li>
            <li className="flex items-center gap-2">
              <Lock size={14} className="text-success" /> Each slot is held for one customer only — no double bookings
            </li>
          </ul>
        </div>
      </div>

      <BookingConfirmModal
        open={modalOpen}
        onClose={closeModal}
        onConfirm={confirm}
        service={service}
        providerName={provider?.name ?? service.providerName}
        dayLabel={day?.long ?? ''}
        slot={activeSlot}
        total={total}
        bookingRef={bookedRef}
      />
    </aside>
  );
}

export default function BookingPanel({ service }: { service: Service }) {
  return (
    <ToastProvider>
      <PanelInner service={service} />
    </ToastProvider>
  );
}