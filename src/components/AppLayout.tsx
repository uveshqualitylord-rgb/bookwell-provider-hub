'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import Sidebar, { NavItem } from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import { ToastProvider } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { roleHome, type Role } from '@/lib/mockData';

interface AppLayoutProps {
  children: React.ReactNode;
  navItems: NavItem[];
  workspaceLabel: string;
  workspaceSub: string;
  userName: string;
  userRole: string;
  userImage: string;
  userAlt: string;
}

export default function AppLayout({
  children,
  navItems,
  workspaceLabel,
  workspaceSub,
  userName,
  userRole,
  userImage,
  userAlt,
}: AppLayoutProps) {
  const router = useRouter();
  const { user, profile, loading, profileLoading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const checking = loading || (user && profileLoading);
  const actualRole = profile?.role as Role | undefined;
  const allowed = !!user && !!profile && profile.status === 'Active' && actualRole === userRole;

  useEffect(() => {
    if (checking) return;
    if (!user) {
      router.replace('/sign-up-login-screen');
      return;
    }
    if (profile?.status === 'Pending Approval') {
      router.replace('/provider-dashboard');
      return;
    }
    if (profile && profile.status === 'Suspended') {
      router.replace('/sign-up-login-screen');
      return;
    }
    if (profile && actualRole && actualRole !== userRole) {
      router.replace(roleHome[actualRole]);
    }
  }, [checking, user, profile, actualRole, userRole, router]);

  if (checking || !allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 size={28} className="animate-spin text-primary" aria-label="Loading your workspace" />
      </div>
    );
  }

  const displayName = profile?.full_name || userName;
  const displayImage = profile?.avatar_url || userImage;

  return (
    <ToastProvider>
      <div className="min-h-screen bg-background">
        <Sidebar
          items={navItems}
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((v) => !v)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          workspaceLabel={workspaceLabel}
          workspaceSub={workspaceSub}
        />
        <div
          className={`transition-[padding] duration-300 ease-in-out ${
            collapsed ? 'lg:pl-16' : 'lg:pl-60'
          }`}
        >
          <Topbar
            onOpenMobileNav={() => setMobileOpen(true)}
            userName={displayName}
            userRole={userRole}
            userImage={displayImage}
            userAlt={userAlt}
          />
          <main className="mx-auto w-full max-w-screen-2xl px-4 py-6 lg:px-8 xl:px-10 2xl:px-16">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}