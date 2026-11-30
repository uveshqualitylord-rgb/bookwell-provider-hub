'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Award, CalendarCheck, Timer, MapPin, Star, BadgeCheck } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import StarRating from '@/components/ui/StarRating';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useStore, getProvider } from '@/lib/mockStore';
import ReviewsSection from '@/app/service-details/components/ReviewsSection';

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ProviderProfileView({ providerId }: { providerId: string }) {
  const { services, ready, availability } = useStore();
  const provider = getProvider(providerId);

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-screen-2xl px-4 py-12 lg:px-8">
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="mx-auto w-full max-w-screen-2xl px-4 py-12 lg:px-8">
        <EmptyState icon={<Star size={24} />} title="Provider not found" description="This provider profile does not exist or is no longer listed." />
      </div>
    );
  }

  const offered = services.filter((s) => s.providerId === provider.id && s.active !== false && s.moderation !== 'Hidden');
  const rules = availability[provider.id] ?? [];
  const facts = [
    { id: 'f1', icon: <Award size={16} />, label: `${provider.yearsExperience} yrs experience` },
    { id: 'f2', icon: <CalendarCheck size={16} />, label: `${provider.bookingsDone.toLocaleString('en-US')} bookings done` },
    { id: 'f3', icon: <Timer size={16} />, label: `Replies in ~${provider.replyMinutes} min` },
    { id: 'f4', icon: <MapPin size={16} />, label: provider.location },
  ];

  return (
    <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 lg:px-8 xl:px-10 2xl:px-16">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/service-discovery" className="font-medium transition-colors hover:text-primary">Discover</Link>
        <ChevronRight size={14} />
        <span className="font-semibold text-foreground">{provider.name}</span>
      </nav>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 md:flex-row md:items-center">
        <AppImage src={provider.image} alt={provider.alt} width={120} height={120} className="h-[120px] w-[120px] rounded-2xl object-cover" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-foreground md:text-3xl">{provider.name}</h1>
            <span className="flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success">
              <BadgeCheck size={13} /> Verified
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{provider.headline} · {provider.business}</p>
          <div className="mt-3 flex items-center gap-2">
            <StarRating value={provider.rating} />
            <span className="text-sm font-bold text-card-foreground tabular">{provider.rating.toFixed(2)}</span>
            <span className="text-sm text-muted-foreground">({provider.reviewCount} reviews)</span>
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5">
            {facts.map((f) => (
              <li key={f.id} className="flex items-center gap-1.5 text-sm text-card-foreground">
                <span className="text-primary">{f.icon}</span> {f.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-8">
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-bold text-card-foreground">About {provider.name.split(' ')[0]}</h2>
            <p className="mt-2 text-sm leading-relaxed text-card-foreground">{provider.bio}</p>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-bold text-foreground">Services offered</h2>
            {offered.length === 0 ? (
              <EmptyState icon={<Star size={24} />} title="No active services" description="This provider has not published any services yet." />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {offered.map((s) => (
                  <li key={s.id} className="overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-md">
                    <AppImage src={s.image} alt={s.alt} width={480} height={200} className="h-40 w-full object-cover" />
                    <div className="p-4">
                      <p className="text-sm font-bold text-card-foreground">{s.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{s.durationMin} min · {s.location}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <p className="text-lg font-extrabold text-card-foreground tabular">${s.price}</p>
                        <Link href={`/service-details?id=${encodeURIComponent(s.id)}`} className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition-all hover:opacity-90 active:scale-95">
                          Book now
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ReviewsSection providerId={provider.id} />
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold text-card-foreground">Weekly availability</h2>
            <ul className="mt-3 grid grid-cols-7 gap-1.5 text-center">
              {dayNames.map((d, i) => {
                const rule = rules.find((r) => r.dayOfWeek === i);
                const works = rule ? rule.enabled : provider.workDays.includes(i);
                return (
                  <li
                    key={d}
                    className={`rounded-lg py-2 text-xs font-bold ${works ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground/60'}`}
                    title={works ? 'Available' : 'Day off'}
                  >
                    {d}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">Open slots are shown live when you pick a date while booking.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
