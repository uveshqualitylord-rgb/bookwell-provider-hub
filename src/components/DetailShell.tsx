'use client';

import React, { Suspense } from 'react';
import AppLayout from '@/components/AppLayout';
import { customerNav, providerNav, adminNav } from '@/lib/navConfig';
import type { Role } from '@/lib/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import noImageAsset from '@/assets/no_image.png.asset.json';

const roleConfig: Record<
  Role,
  {nav: () => ReturnType<typeof customerNav>;label: string;sub: string;}> =
{
  customer: { nav: () => customerNav('c-bookings'), label: 'Customer account', sub: 'BookNest member' },
  provider: { nav: () => providerNav('p-requests'), label: 'Provider workspace', sub: 'Provider account' },
  admin: { nav: () => adminNav('a-bookings'), label: 'Platform admin', sub: 'BookNest Ops' }
};

const FALLBACK_IMG = noImageAsset.url;

function Inner({ children, navActiveId }: {children: React.ReactNode;defaultRole: Role;navActiveId?: string;}) {
  const { profile, loading, profileLoading } = useAuth();

  // The detail screen always renders in the signed-in user's own role workspace.
  const role: Role | undefined = profile?.role;
  if (loading || profileLoading || !role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 size={28} className="animate-spin text-primary" aria-label="Loading" />
      </div>);

  }
  const cfg = roleConfig[role];
  let items = cfg.nav();
  if (navActiveId) items = items.map((i) => ({ ...i, active: i.id === navActiveId }));
  return (
    <AppLayout
      navItems={items}
      workspaceLabel={cfg.label}
      workspaceSub={cfg.sub}
      userName={profile?.full_name ?? 'Account'}
      userRole={role}
      userImage={profile?.avatar_url || FALLBACK_IMG}
      userAlt={`${profile?.full_name ?? 'User'} profile photo`}>
      
      {children}
    </AppLayout>);

}

export default function DetailShell({
  children,
  defaultRole = 'customer',
  navActiveId




}: {children: React.ReactNode;defaultRole?: Role;navActiveId?: string;}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <Inner defaultRole={defaultRole} {...(navActiveId !== undefined ? { navActiveId } : {})}>
        {children}
      </Inner>
    </Suspense>);

}