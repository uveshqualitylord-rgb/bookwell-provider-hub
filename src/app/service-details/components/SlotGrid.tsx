'use client';

import React from 'react';

type SlotState = 'open' | 'booked' | 'unavailable' | 'past';

interface SlotGridProps {
  slots: { time: string; state: SlotState }[];
  selected: string | null;
  onSelect: (time: string) => void;
  providerFirstName?: string;
}

const stateTitle: Record<SlotState, string> = {
  open: 'Available',
  booked: 'Already booked',
  unavailable: 'Provider unavailable',
  past: 'This time has passed',
};

export default function SlotGrid({ slots, selected, onSelect, providerFirstName = 'This provider' }: SlotGridProps) {
  const allClosed = slots.every((s) => s.state !== 'open');

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {slots.map((s) => {
          const isSelected = selected === s.time;
          const disabled = s.state !== 'open';
          return (
            <button
              key={`slot-${s.time}`}
              disabled={disabled}
              title={stateTitle[s.state]}
              aria-pressed={isSelected}
              onClick={() => onSelect(s.time)}
              className={`rounded-lg border px-1 py-2 text-xs font-bold transition-all duration-150 tabular ${
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : disabled
                  ? 'cursor-not-allowed border-transparent bg-muted text-muted-foreground/60'
                  : 'border-input bg-card text-card-foreground hover:border-primary hover:bg-primary/5 active:scale-95'
              } ${s.state === 'booked' ? 'line-through' : ''}`}
            >
              {s.time}
            </button>
          );
        })}
      </div>
      {allClosed && (
        <p className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
          {providerFirstName} has no open slots on this day. Try another date or provider.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded border border-input bg-card" /> Open
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-primary" /> Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-muted" /> Booked / unavailable
        </span>
      </div>
    </div>
  );
}