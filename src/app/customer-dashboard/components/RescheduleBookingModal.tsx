'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Info, Loader2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import DateStrip from '@/app/service-details/components/DateStrip';
import SlotGrid from '@/app/service-details/components/SlotGrid';
import type { Booking, BookingDay } from '@/lib/mockData';
import { buildBookingDays, hasSlotPassed, timeSlots } from '@/lib/mockData';
import { useStore } from '@/lib/mockStore';

interface RescheduleBookingModalProps {
  booking: Booking | null;
  onClose: () => void;
  onConfirm: (dateKey: string, time: string, reason: string) => void | Promise<void>;
}

function parseSlotMinutes(slot: string): number {
  const [time = '00:00', ap = 'AM'] = slot.split(' ');
  const timeParts = time.split(':').map(Number);
  const h = timeParts[0] ?? 0;
  const m = timeParts[1] ?? 0;
  return ((h % 12) + (ap === 'PM' ? 12 : 0)) * 60 + m;
}

function toMinutes(hhmm: string): number {
  const parts = hhmm.split(':').map(Number);
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  return h * 60 + (m || 0);
}

export default function RescheduleBookingModal({ booking, onClose, onConfirm }: RescheduleBookingModalProps) {
  const store = useStore();
  const [days, setDays] = useState<BookingDay[]>([]);
  const [dayKey, setDayKey] = useState('');
  const [slot, setSlot] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!booking) return;
    const list = buildBookingDays(14);
    setDays(list);
    setDayKey(list[0]?.key ?? '');
    setSlot(null);
    setReason('');
  }, [booking?.uuid]); // eslint-disable-line react-hooks/exhaustive-deps

  const providerCode = booking?.providerId ?? '';
  const day = days.find((d) => d.key === dayKey);

  const slotStates = useMemo(() => {
    if (!day || !booking) return timeSlots.map((t) => ({ time: t, state: 'unavailable' as const }));
    const taken = new Set(
      store.reservations.filter((r) => r.providerId === providerCode && r.dateKey === dayKey).map((r) => r.time)
    );
    const rules = store.availability[providerCode] ?? [];
    const rule = rules.find((r) => r.dayOfWeek === day.dow);
    const provider = store.providers.find((p) => p.id === providerCode);
    const worksToday = rule ? rule.enabled : provider?.workDays.includes(day.dow) ?? true;
    const startMin = rule ? toMinutes(rule.start) : 0;
    const endMin = rule ? toMinutes(rule.end) : 24 * 60;
    return timeSlots.map((t) => {
      const m = parseSlotMinutes(t);
      let state: 'open' | 'booked' | 'unavailable' | 'past' = 'open';
      const isCurrent = dayKey === booking.dateKey && t === booking.time;
      if (hasSlotPassed(day.key, t)) state = 'past';
      else if (!worksToday || m < startMin || m >= endMin) state = 'unavailable';
      else if (isCurrent || taken.has(t)) state = 'booked';
      return { time: t, state };
    });
  }, [day, days, booking, dayKey, providerCode, store.reservations, store.availability, store.providers]);

  const activeSlot = slot && slotStates.find((s) => s.time === slot)?.state === 'open' ? slot : null;

  const submit = async () => {
    if (!activeSlot || !dayKey) return;
    setBusy(true);
    try {
      await onConfirm(dayKey, activeSlot, reason.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={booking !== null}
      onClose={onClose}
      title="Reschedule appointment"
      description={booking ? `${booking.serviceTitle} with ${booking.providerName} · now ${booking.date}, ${booking.time}` : undefined}
      footer={
        <>
          <button
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            Keep current time
          </button>
          <button
            onClick={submit}
            disabled={busy || !activeSlot}
            className="flex min-w-[170px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Sending…
              </>
            ) : (
              'Send reschedule request'
            )}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-3 rounded-xl border border-info/30 bg-info/10 p-3.5">
          <Info size={18} className="mt-0.5 shrink-0 text-info" />
          <p className="text-sm text-card-foreground">
            You can reschedule <span className="font-bold">only once</span>, to another time with the same provider. The price stays the same. {booking?.providerName ?? 'The provider'} must approve the new time; until then your current time stays booked.
          </p>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-card-foreground">Choose a new date</p>
          <DateStrip days={days} selected={dayKey} onSelect={(k) => { setDayKey(k); setSlot(null); }} />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-card-foreground">Choose a new time</p>
          <SlotGrid
            slots={slotStates}
            selected={activeSlot}
            onSelect={setSlot}
            providerFirstName={booking?.providerName.split(' ')[0] ?? 'This provider'}
          />
        </div>
        <div>
          <label htmlFor="reschedule-reason" className="mb-1.5 block text-sm font-semibold text-card-foreground">
            Reason (optional)
          </label>
          <textarea
            id="reschedule-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            maxLength={300}
            placeholder="Let the provider know why you need a new time…"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>
    </Modal>
  );
}
