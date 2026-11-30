'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { BookingStatus } from '@/lib/mockData';
import { statusStyles } from '@/lib/mockData';

interface StatusMenuProps {
  current: BookingStatus;
  onChange: (s: BookingStatus) => void;
  children: React.ReactNode;
  options?: BookingStatus[];
}

const defaultOptions: BookingStatus[] = ['Confirmed', 'In Progress', 'Completed', 'No-show', 'Cancelled'];

export default function StatusMenu({ current, onChange, children, options = defaultOptions }: StatusMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Change status"
        className="rounded-full transition-all duration-150 hover:ring-2 hover:ring-ring/40 active:scale-95"
      >
        {children}
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-30 mt-1.5 w-44 rounded-xl border border-border bg-card p-1.5 shadow-xl animate-pop-in"
        >
          {options.map((o) => (
            <li key={`opt-${o}`}>
              <button
                role="option"
                aria-selected={o === current}
                onClick={() => {
                  setOpen(false);
                  if (o !== current) onChange(o);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted"
              >
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[o]}`}>{o}</span>
                {o === current && <Check size={14} className="text-primary" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}