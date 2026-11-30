'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import Toggle from '@/components/ui/Toggle';
import { useToast } from '@/components/ui/Toast';
import { useStore, saveAvailabilityInStore, type AvailabilityRule } from '@/lib/mockStore';

interface DayRule {
  id: string;
  dayOfWeek: number;
  day: string;
  enabled: boolean;
  start: string;
  end: string;
}

// Display order Monday → Sunday; dayOfWeek uses 0 = Sunday.
const DAYS: { id: string; dayOfWeek: number; day: string }[] = [
  { id: 'av-mon', dayOfWeek: 1, day: 'Monday' },
  { id: 'av-tue', dayOfWeek: 2, day: 'Tuesday' },
  { id: 'av-wed', dayOfWeek: 3, day: 'Wednesday' },
  { id: 'av-thu', dayOfWeek: 4, day: 'Thursday' },
  { id: 'av-fri', dayOfWeek: 5, day: 'Friday' },
  { id: 'av-sat', dayOfWeek: 6, day: 'Saturday' },
  { id: 'av-sun', dayOfWeek: 0, day: 'Sunday' },
];

function buildRules(saved: AvailabilityRule[]): DayRule[] {
  return DAYS.map((d) => {
    const s = saved.find((r) => r.dayOfWeek === d.dayOfWeek);
    return { ...d, enabled: s?.enabled ?? false, start: s?.start ?? '09:00', end: s?.end ?? '17:00' };
  });
}

export default function AvailabilityEditor() {
  const toast = useToast();
  const { availability, myProvider, ready } = useStore();
  const [rules, setRules] = useState<DayRule[]>(() => buildRules([]));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [buffer, setBuffer] = useState(15);

  // Load saved rules once the provider's data is available (and whenever it changes while pristine).
  useEffect(() => {
    if (!ready || !myProvider || dirty) return;
    setRules(buildRules(availability[myProvider.code] ?? []));
    setBuffer(myProvider.bufferMinutes);
  }, [ready, myProvider, availability, dirty]);

  const update = (id: string, patch: Partial<DayRule>) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setDirty(true);
  };

  const invalid = rules.filter((r) => r.enabled && r.start >= r.end).map((r) => r.id);

  const save = async () => {
    if (invalid.length > 0) {
      toast.push('error', 'Closing time must be after opening time');
      return;
    }
    setSaving(true);
    const res = await saveAvailabilityInStore(
      rules.map((r) => ({ dayOfWeek: r.dayOfWeek, enabled: r.enabled, start: r.start, end: r.end })),
      buffer
    );
    setSaving(false);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not save availability');
      return;
    }
    setDirty(false);
    toast.push('success', 'Availability updated — new slots are live');
  };

  const timeInput =
    'rounded-md border bg-card px-2 py-1.5 text-xs font-semibold text-card-foreground tabular focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-40';

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-bold text-card-foreground">Weekly availability</h2>
        <p className="text-xs text-muted-foreground">Customers can only book inside these hours</p>
      </div>

      <ul className="divide-y divide-border px-5">
        {rules.map((r) => {
          const bad = invalid.includes(r.id);
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <Toggle checked={r.enabled} onChange={(v) => update(r.id, { enabled: v })} label={`${r.day} availability`} />
              <span className={`w-24 text-sm font-semibold ${r.enabled ? 'text-card-foreground' : 'text-muted-foreground'}`}>
                {r.day}
              </span>
              {r.enabled ? (
                <div className="flex items-center gap-1.5">
                  <label className="sr-only" htmlFor={`${r.id}-start`}>
                    {r.day} start time
                  </label>
                  <input
                    id={`${r.id}-start`}
                    type="time"
                    value={r.start}
                    onChange={(e) => update(r.id, { start: e.target.value })}
                    className={`${timeInput} ${bad ? 'border-destructive' : 'border-input'}`}
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <label className="sr-only" htmlFor={`${r.id}-end`}>
                    {r.day} end time
                  </label>
                  <input
                    id={`${r.id}-end`}
                    type="time"
                    value={r.end}
                    onChange={(e) => update(r.id, { end: e.target.value })}
                    className={`${timeInput} ${bad ? 'border-destructive' : 'border-input'}`}
                  />
                </div>
              ) : (
                <span className="text-xs font-semibold text-muted-foreground">Day off</span>
              )}
              {bad && <p className="w-full text-xs font-medium text-destructive">End time must be after start time</p>}
            </li>
          );
        })}
      </ul>

      <div className="space-y-3 border-t border-border px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <label htmlFor="buffer" className="text-sm font-semibold text-card-foreground">
              Buffer between appointments
            </label>
            <p className="text-xs text-muted-foreground">Prevents back-to-back bookings</p>
          </div>
          <select
            id="buffer"
            value={buffer}
            onChange={(e) => {
              setBuffer(Number(e.target.value));
              setDirty(true);
            }}
            className="rounded-md border border-input bg-card px-2.5 py-1.5 text-sm font-semibold text-card-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {[0, 10, 15, 30].map((m) => (
              <option key={`buf-${m}`} value={m}>
                {m === 0 ? 'None' : `${m} min`}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={save}
          disabled={!dirty || saving || !myProvider}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 size={15} className="animate-spin" /> Saving…
            </>
          ) : (
            <>
              <Save size={15} /> {dirty ? 'Save availability' : 'Availability saved'}
            </>
          )}
        </button>
      </div>
    </section>
  );
}