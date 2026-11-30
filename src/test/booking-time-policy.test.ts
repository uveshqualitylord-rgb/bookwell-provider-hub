import { describe, expect, it } from 'vitest';
import { hasSlotPassed } from '@/lib/mockData';

describe('BookNest future appointment times', () => {
  const now = new Date(2026, 0, 12, 10, 0, 0);

  it('does not offer an earlier time on the same day for a booking or reschedule', () => {
    expect(hasSlotPassed('2026-01-12', '9:59 AM', now)).toBe(true);
  });

  it('allows a later time on the same day', () => {
    expect(hasSlotPassed('2026-01-12', '10:01 AM', now)).toBe(false);
  });

  it('treats a slot that starts now as no longer available', () => {
    expect(hasSlotPassed('2026-01-12', '10:00 AM', now)).toBe(true);
  });
});