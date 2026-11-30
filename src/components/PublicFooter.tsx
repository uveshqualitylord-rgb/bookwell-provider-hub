import React from 'react';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';

const columns = [
  {
    id: 'col-customers',
    title: 'Customers',
    links: [
      { id: 'f-discover', label: 'Discover services', href: '/service-discovery' },
      { id: 'f-bookings', label: 'My bookings', href: '/customer-dashboard/bookings' },
      { id: 'f-signin', label: 'Sign in', href: '/sign-up-login-screen' },
    ],
  },
  {
    id: 'col-providers',
    title: 'Providers',
    links: [
      { id: 'f-join', label: 'Become a provider', href: '/sign-up-login-screen' },
      { id: 'f-console', label: 'Provider console', href: '/provider-dashboard' },
    ],
  },
  {
    id: 'col-platform',
    title: 'Platform',
    links: [
      { id: 'f-admin', label: 'Admin console', href: '/admin-dashboard' },
      { id: 'f-audit', label: 'Audit log', href: '/admin-dashboard/audit-log' },
    ],
  },
];

const legalLinks = [
  { id: 'l-terms', label: 'Terms of Service', href: '/terms' },
  { id: 'l-privacy', label: 'Privacy Policy', href: '/privacy' },
];

export default function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto grid w-full max-w-screen-2xl gap-10 px-4 py-12 lg:grid-cols-[1.5fr_3fr] lg:px-8 xl:px-10 2xl:px-16">
        <div>
          <BrandLogo />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Book trusted local providers in under a minute. Real availability, no phone tag.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns?.map((c) => (
            <div key={c?.id}>
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--teal-deep)]">
                {c?.title}
              </p>
              <ul className="mt-3 space-y-2">
                {c?.links?.map((l) => (
                  <li key={l?.id}>
                    <Link
                      href={l?.href}
                      className="text-sm text-card-foreground transition-colors hover:text-primary"
                    >
                      {l?.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-col gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8 xl:px-10 2xl:px-16">
          <p>© 2026 BookNest Labs, Inc. All rights reserved.</p>
          <ul className="flex items-center gap-4">
            {legalLinks?.map((l) => (
              <li key={l?.id}>
                <Link href={l?.href} className="font-medium transition-colors hover:text-primary">
                  {l?.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}