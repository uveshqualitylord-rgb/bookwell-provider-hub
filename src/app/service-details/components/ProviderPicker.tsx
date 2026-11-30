'use client';

import React from 'react';
import { Check, Star } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import type { Provider } from '@/lib/mockData';

interface ProviderPickerProps {
  providers: Provider[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function ProviderPicker({ providers, selectedId, onSelect }: ProviderPickerProps) {
  return (
    <ul className="space-y-2" role="radiogroup" aria-label="Choose a provider">
      {providers.map((p) => {
        const active = p.id === selectedId;
        return (
          <li key={p.id}>
            <button
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(p.id)}
              className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-150 active:scale-[0.99] ${
                active
                  ? 'border-primary bg-primary/5 ring-1 ring-primary' :'border-input bg-card hover:border-primary/50'
              }`}
            >
              <AppImage
                src={p.image}
                alt={p.alt}
                width={44}
                height={44}
                className="h-11 w-11 shrink-0 rounded-lg object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-card-foreground">{p.name}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Star size={12} className="fill-accent text-accent" /> {p.rating.toFixed(2)}
                  </span>
                  <span>· {p.yearsExperience} yrs</span>
                  <span className="truncate">· {p.location}</span>
                </span>
              </span>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  active ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
                }`}
              >
                {active && <Check size={12} />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
