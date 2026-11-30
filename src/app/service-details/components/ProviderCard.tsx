'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Award, CalendarCheck, MessageCircle, Timer } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import type { Service } from '@/lib/mockData';
import { useStore, getProvider } from '@/lib/mockStore';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { messagingService } from '@/lib/messagingService';

export default function ProviderCard({ service }: { service: Service }) {
  useStore();
  const router = useRouter();
  const toast = useToast();
  const { user, profile } = useAuth();
  const [starting, setStarting] = useState(false);
  const provider = getProvider(service.providerId);

  const handleMessage = async () => {
    if (!user) {
      router.push('/sign-up-login-screen');
      return;
    }
    if (profile?.role !== 'customer') {
      toast.push('info', 'Only customers can message providers from a listing');
      return;
    }
    if (!provider?.userId) {
      toast.push('error', 'This provider is not available for messaging yet');
      return;
    }
    setStarting(true);
    const res = await messagingService.startConversation(provider.userId, 'direct');
    setStarting(false);
    if (!res.ok || !res.conversationId) {
      toast.push('error', res.reason ?? 'Could not start a conversation');
      return;
    }
    router.push(`/customer-dashboard/messages?c=${res.conversationId}`);
  };

  const facts = [
    { id: 'pf-1', icon: <Award size={16} />, label: `${provider?.yearsExperience ?? 0} yrs experience` },
    { id: 'pf-2', icon: <CalendarCheck size={16} />, label: `${(provider?.bookingsDone ?? 0).toLocaleString('en-US')} bookings done` },
    { id: 'pf-3', icon: <Timer size={16} />, label: `Replies in ~${provider?.replyMinutes ?? 30} min` },
  ];

  return (
    <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <h2 className="text-lg font-bold text-card-foreground">Meet your provider</h2>
      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
        <AppImage
          src={service.providerImage}
          alt={service.providerAlt}
          width={84}
          height={84}
          className="h-[84px] w-[84px] rounded-2xl object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-card-foreground">{service.providerName}</p>
          <p className="text-sm text-muted-foreground">
            {provider?.headline ?? 'Verified provider'} · {provider?.business ?? 'BookNest'}, {provider?.location ?? service.location}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
            {facts.map((f) => (
              <li key={f.id} className="flex items-center gap-1.5 text-sm text-card-foreground">
                <span className="text-primary">{f.icon}</span>
                {f.label}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <Link
            href={`/providers/${service.providerId}`}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95"
          >
            View profile
          </Link>
          <button
            onClick={handleMessage}
            disabled={starting}
            className="flex items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-60"
          >
            <MessageCircle size={16} /> {starting ? 'Opening…' : 'Message'}
          </button>
        </div>
      </div>
    </section>
  );
}