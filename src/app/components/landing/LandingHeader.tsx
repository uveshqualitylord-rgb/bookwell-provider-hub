'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, Search, X } from 'lucide-react';
import AppLogo from '@/components/ui/AppLogo';
import { useAuth } from '@/contexts/AuthContext';
import { postLoginPath } from '@/lib/auth-policy';

const links = [
  { id: 'ln-1', label: 'Services', href: '#categories', active: true },
  { id: 'ln-2', label: 'How it works', href: '#how-it-works', active: false },
  { id: 'ln-3', label: 'Why BookNest', href: '#trust', active: false },
  { id: 'ln-4', label: 'For providers', href: '#providers', active: false },
];

export default function LandingHeader() {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const role = profile?.role;
  const signedIn = !!user && !!role;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 ${
        scrolled
          ? 'border-b border-border bg-background/90 backdrop-blur-md' :'border-b border-border/60 bg-background'
      }`}
    >
      <div className="mx-auto flex h-[4.25rem] w-full max-w-[1280px] items-center gap-6 px-4 md:px-6 lg:px-12">
        <Link href="/" className="flex items-center gap-2" aria-label="BookNest home">
          <AppLogo size={32} />
          <span className="text-xl font-extrabold tracking-tight text-primary">BookNest</span>
        </Link>

        <Link
          href="/service-discovery"
          className="ml-2 hidden h-10 w-56 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-primary lg:flex"
          aria-label="Search verified services"
        >
          <Search size={16} />
          <span className="truncate">Search verified services</span>
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map((l) => (
            <a
              key={l.id}
              href={l.href}
              className={`relative px-3.5 py-2 text-sm font-semibold transition-colors hover:text-primary ${
                l.active ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {l.label}
              {l.active && (
                <span className="absolute inset-x-3.5 -bottom-[1.1rem] h-0.5 rounded-full bg-primary" />
              )}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <Link
              href={profile ? postLoginPath(profile.role, profile.status) : '/customer-dashboard'}
              className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:-translate-y-px hover:bg-[var(--teal-deep)] active:scale-95"
            >
              Go to dashboard
            </Link>
          ) : (
            <Link
              href="/sign-up-login-screen"
              className="inline-flex h-10 items-center rounded-md px-4 text-sm font-semibold text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            >
              Sign in
            </Link>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
          className="ml-auto rounded-md p-2 text-foreground transition-colors hover:bg-muted md:hidden"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="animate-fade-in border-t border-border bg-background px-4 py-4 md:hidden">
          {links.map((l) => (
            <a
              key={`m-${l.id}`}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted"
            >
              {l.label}
            </a>
          ))}
          <div className="mt-3 grid gap-2">
            {signedIn ? (
              <Link
                href={profile ? postLoginPath(profile.role, profile.status) : '/customer-dashboard'}
                className="rounded-md bg-primary py-3 text-center text-sm font-semibold text-primary-foreground"
              >
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-up-login-screen"
                  className="rounded-md border border-input py-3 text-center text-sm font-semibold text-foreground"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up-login-screen"
                  className="rounded-md bg-primary py-3 text-center text-sm font-semibold text-primary-foreground"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
