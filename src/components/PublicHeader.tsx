'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X, LogIn, CalendarCheck, LayoutDashboard, LogOut } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { useAuth } from '@/contexts/AuthContext';
import { postLoginPath } from '@/lib/auth-policy';
import { clearStore } from '@/lib/mockStore';

export default function PublicHeader({ activeId }: { activeId?: string }) {
  const router = useRouter();
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const role = profile?.role;

  const links = [
    { id: 'nav-discover', label: 'Discover services', href: '/service-discovery' },
    ...(role === 'customer' ? [{ id: 'nav-bookings', label: 'My bookings', href: '/customer-dashboard/bookings' }] : []),
    ...(!user ? [{ id: 'nav-provider', label: 'For providers', href: '/sign-up-login-screen' }] : []),
  ];

  const handleSignOut = async () => {
    setOpen(false);
    try {
      await signOut();
    } finally {
      clearStore();
      router.replace('/sign-up-login-screen');
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-[4.25rem] w-full max-w-screen-2xl items-center gap-6 px-4 lg:px-8 xl:px-10 2xl:px-16">
        <BrandLogo hideTextOnMobile={false} />
        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.id}
              href={l.href}
              className={`rounded-md px-3.5 py-2 text-sm font-semibold transition-all duration-150 active:scale-95 ${
                activeId === l.id
                  ? 'bg-primary/10 text-primary' :'text-muted-foreground hover:bg-primary/10 hover:text-primary'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          {user && role ? (
            <>
              <Link
                href={profile ? postLoginPath(profile.role, profile.status) : '/customer-dashboard'}
                className="flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:-translate-y-px hover:bg-[var(--teal-deep)] active:scale-95"
              >
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-foreground transition-all duration-150 hover:bg-muted active:scale-95"
              >
                <LogOut size={16} /> Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/sign-up-login-screen"
                className="flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:-translate-y-px hover:bg-[var(--teal-deep)] active:scale-95"
              >
                <LogIn size={16} /> Sign in
              </Link>
              <Link
                href="/sign-up-login-screen"
                className="flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:-translate-y-px hover:bg-[var(--teal-deep)] active:scale-95"
              >
                <CalendarCheck size={16} /> Get started
              </Link>
            </>
          )}
        </div>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          className="ml-auto rounded-lg p-2 text-foreground transition-all hover:bg-muted active:scale-95 md:hidden"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-border bg-card px-4 py-3 animate-fade-in md:hidden">
          {links.map((l) => (
            <Link
              key={`m-${l.id}`}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-card-foreground transition-colors hover:bg-muted"
            >
              {l.label}
            </Link>
          ))}
          {user && role ? (
            <>
              <Link
                href={profile ? postLoginPath(profile.role, profile.status) : '/customer-dashboard'}
                onClick={() => setOpen(false)}
                className="mt-2 block rounded-lg bg-primary px-3 py-2.5 text-center text-sm font-semibold text-primary-foreground"
              >
                Dashboard
              </Link>
              <button
                onClick={handleSignOut}
                className="mt-2 block w-full rounded-lg border border-input px-3 py-2.5 text-center text-sm font-semibold text-foreground"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/sign-up-login-screen"
              onClick={() => setOpen(false)}
              className="mt-2 block rounded-lg bg-primary px-3 py-2.5 text-center text-sm font-semibold text-primary-foreground"
            >
              Sign in / Create account
            </Link>
          )}
        </div>
      )}
    </header>
  );
}