'use client';

import React from 'react';
import AppLayout from '@/components/AppLayout';
import { providerNav } from '@/lib/navConfig';
import ProviderDashboardContent from '@/app/provider-dashboard/components/ProviderDashboardContent';
import ProviderSectionContent from '@/app/provider-dashboard/components/ProviderSectionContent';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/lib/mockStore';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppLogo from '@/components/ui/AppLogo';
import noImageAsset from '@/assets/no_image.png.asset.json';

export type ProviderSection = 'today' | 'requests' | 'calendar' | 'messages' | 'complaints' | 'availability' | 'services' | 'earnings';

const navIdBySection: Record<ProviderSection, string> = {
  today: 'p-today',
  requests: 'p-requests',
  calendar: 'p-calendar',
  messages: 'p-messages',
  complaints: 'p-complaints',
  availability: 'p-availability',
  services: 'p-services',
  earnings: 'p-earnings',
};

export default function ProviderShell({ section = 'today' }: { section?: ProviderSection }) {
  const { profile, signOut } = useAuth();
  const router = useRouter();
  const { providers, myProvider, cases } = useStore();

  if (profile?.status === 'Pending Approval') {
    const leave = async () => {
      await signOut();
      router.replace('/sign-up-login-screen');
    };

    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
        <section className="w-full max-w-lg text-center">
          <div className="mb-6 flex justify-center"><AppLogo size={48} /></div>
          <p className="eyebrow">Provider access</p>
          <h1 className="mt-3 text-3xl font-bold text-foreground">Your application is under review</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Provider tools become available after an administrator approves your account. You can browse services while you wait.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/service-discovery" className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
              Browse services
            </Link>
            <button type="button" onClick={() => void leave()} className="inline-flex min-h-10 items-center justify-center rounded-md border border-input px-4 py-2 text-sm font-semibold text-foreground">
              Sign out
            </button>
          </div>
        </section>
      </main>
    );
  }

  const mine = providers.find((p) => p.uuid === myProvider?.uuid);
  const awaiting = cases.filter((c) => c.status === 'With Provider').length;
  return (
    <AppLayout
      navItems={providerNav(navIdBySection[section], myProvider?.code).map((i) =>
        i.id === 'p-complaints' && awaiting > 0 ? { ...i, badge: awaiting } : i
      )}
      workspaceLabel={mine?.business || profile?.full_name || 'Provider workspace'}
      workspaceSub="Provider · Active"
      userName={profile?.full_name ?? 'Provider'}
      userRole="provider"
      userImage={profile?.avatar_url || mine?.image || noImageAsset.url}
      userAlt={`${profile?.full_name ?? 'Provider'} profile photo`}
    >
      {section === 'today' ? <ProviderDashboardContent /> : <ProviderSectionContent section={section} />}
    </AppLayout>
  );
}