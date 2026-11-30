'use client';

import React from 'react';

export interface DayOption {
  id: string;
  key: string;
  weekday: string;
  day: number;
  label: string;
}

interface DateStripProps {
  days: DayOption[];
  selected: string;
  onSelect: (key: string) => void;
}

export default function DateStrip({ days, selected, onSelect }: DateStripProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin" role="listbox" aria-label="Available dates">
      {days.map((d) => {
        const active = d.key === selected;
        return (
          <button
            key={d.id}
            role="option"
            aria-selected={active}
            onClick={() => onSelect(d.key)}
            className={`flex min-w-[56px] flex-col items-center rounded-xl border px-2 py-2.5 transition-all duration-150 active:scale-95 ${
              active
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-input bg-card text-card-foreground hover:border-primary/50'
            }`}
          >
            <span className={`text-[11px] font-semibold uppercase ${active ? 'opacity-80' : 'text-muted-foreground'}`}>
              {d.weekday}
            </span>
            <span className="text-lg font-extrabold tabular">{d.day}</span>
          </button>
        );
      })}
    </div>
  );
}