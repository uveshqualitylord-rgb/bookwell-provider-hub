'use client';

import { useMemo } from 'react';
import { useStore } from '@/lib/mockStore';
import { toDateKey, type Booking, type RescheduleRequest } from '@/lib/mockData';

// All bookings belonging to the signed-in provider, plus the derived request/today lists.
export function useProviderBookings() {
  const store = useStore();
  const myCode = store.myProvider?.code;

  return useMemo(() => {
    const mine: Booking[] = myCode ? store.bookings.filter((b) => b.providerId === myCode) : [];
    const mineUuids = new Set(mine.map((b) => b.uuid));
    const rescheduleRequests: RescheduleRequest[] = store.reschedules
      .filter((r) => r.status === 'Pending' && mineUuids.has(r.bookingUuid))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const todayKey = toDateKey(new Date());
    const requests = mine
      .filter((b) => b.status === 'Pending')
      .sort((a, b) => (a.dateKey ?? '').localeCompare(b.dateKey ?? ''));
    const today = mine
      .filter((b) => b.dateKey === todayKey && b.status !== 'Pending' && b.status !== 'Cancelled' && b.status !== 'Rejected')
      .sort((a, b) => toMin(a.time) - toMin(b.time));
    return { ready: store.ready, mine, requests, rescheduleRequests, today };
  }, [store.bookings, store.reschedules, store.ready, myCode]);
}

export function toMin(slot: string): number {
  const [t = '00:00', ap = 'AM'] = slot.split(' ');
  const parts = t.split(':').map(Number);
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  return ((h % 12) + (ap === 'PM' ? 12 : 0)) * 60 + m;
}
