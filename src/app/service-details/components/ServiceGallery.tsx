'use client';

import React, { useMemo, useState } from 'react';
import AppImage from '@/components/ui/AppImage';
import type { Service } from '@/lib/mockData';

export default function ServiceGallery({ service }: { service: Service }) {
  const gallery = useMemo(
    () => [
      { id: 'g-1', src: service.image, alt: service.alt },
      { id: 'g-2', src: service.providerImage, alt: service.providerAlt },
    ],
    [service.image, service.alt, service.providerImage, service.providerAlt]
  );
  const [activeId, setActiveId] = useState('g-1');
  const active = gallery.find((g) => g.id === activeId) ?? gallery[0];

  return (
    <div className="grid gap-3 md:grid-cols-[1fr_110px]">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-foreground">
        <AppImage
          key={active?.id}
          src={active?.src}
          alt={active?.alt}
          fill
          priority
          sizes="(max-width: 1280px) 100vw, 60vw"
          className="animate-fade-in object-cover" />
        
      </div>
      <div className="flex gap-3 md:flex-col">
        {gallery.map((g) =>
        <button
          key={g.id}
          onClick={() => setActiveId(g.id)}
          aria-label={`Show photo: ${g.alt}`}
          className={`relative aspect-[4/3] flex-1 overflow-hidden rounded-xl border-2 transition-all duration-150 active:scale-95 md:flex-none ${
          activeId === g.id ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'}`
          }>
          
            <AppImage src={g.src} alt={g.alt} fill sizes="110px" className="object-cover" />
          </button>
        )}
      </div>
    </div>);

}