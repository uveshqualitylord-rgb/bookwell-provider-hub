import AppLogo from '@/components/ui/AppLogo';
import Link from 'next/link';
import { ArrowRight, Banknote, Inbox, SlidersHorizontal } from 'lucide-react';

const providerTools = [
  { id: 'weekly-hours', icon: <SlidersHorizontal size={18} />, label: 'Set weekly hours and buffers' },
  { id: 'requests', icon: <Inbox size={18} />, label: 'Review booking requests in one place' },
  { id: 'earnings', icon: <Banknote size={18} />, label: 'Track completed bookings and payments' },
];

const marketplaceLinks = [
  { id: 'directory', label: 'Services directory', href: '/service-discovery' },
  { id: 'massage', label: 'Massage & Spa', href: '/service-discovery?category=Massage%20%26%20Spa' },
  { id: 'cleaning', label: 'Home cleaning', href: '/service-discovery?category=Home%20Cleaning' },
  { id: 'tutoring', label: 'Tutoring', href: '/service-discovery?category=Tutoring' },
];

const platformLinks = [
  { id: 'how', label: 'How it works', href: '#how-it-works' },
  { id: 'trust', label: 'Trust and safety', href: '#trust' },
  { id: 'browse', label: 'Browse services', href: '/service-discovery' },
];

const legalLinks = [
  { id: 'privacy', label: 'Privacy policy', href: '/privacy' },
  { id: 'terms', label: 'Terms of service', href: '/terms' },
  { id: 'support', label: 'Sign in and support', href: '/sign-up-login-screen' },
];

export default function LandingCta() {
  return (
    <>
      <section id="providers" className="scroll-mt-20 py-16">
        <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-12">
          <div className="rounded-lg border border-border bg-foreground px-6 py-12 text-background sm:px-10 lg:px-14 lg:py-14">
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <p className="inline-flex rounded-full border border-background/25 bg-background/10 px-3 py-1 text-xs font-bold uppercase text-background">
                  For providers
                </p>
                <h2 className="mt-5 max-w-xl text-4xl leading-tight text-background">
                  Set your schedule. Take bookings in one place.
                </h2>
                <p className="mt-4 max-w-md text-base leading-relaxed text-background/75">
                  Apply for provider access, add your services after approval, and manage requests from your workspace.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/sign-up-login-screen"
                    className="group inline-flex h-11 items-center gap-2 rounded-md bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
                  >
                    Apply as a provider
                    <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    href="/service-discovery"
                    className="inline-flex h-11 items-center rounded-md border border-background/25 px-5 text-sm font-semibold text-background transition-colors hover:bg-background/10"
                  >
                    Browse services
                  </Link>
                </div>
              </div>
              <ul className="space-y-3">
                {providerTools.map((tool) => (
                  <li
                    key={tool.id}
                    className="flex items-center gap-4 rounded-md border border-background/15 bg-background/5 px-5 py-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-background/10 text-primary">
                      {tool.icon}
                    </span>
                    <span className="text-sm font-medium">{tool.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-4 py-12 md:px-6 lg:grid-cols-[1.3fr_0.8fr_0.8fr_1.4fr] lg:px-12">
          <div>
            <div className="flex items-center gap-2">
              <AppLogo size={30} />
              <span className="text-xl font-extrabold text-primary">BookNest</span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Find local services, manage bookings, and request changes from one account.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase text-foreground">Marketplace</p>
            <ul className="mt-4 space-y-2.5">
              {marketplaceLinks.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase text-foreground">BookNest</p>
            <ul className="mt-4 space-y-2.5">
              {platformLinks.map((item) => (
                <li key={item.id}>
                  <a href={item.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="h-fit rounded-lg border border-border bg-background p-6">
            <p className="text-lg font-extrabold text-foreground">Offer a service?</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Apply for provider access and add your services after approval.
            </p>
            <Link
              href="/sign-up-login-screen"
              className="mt-4 inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Start an application
            </Link>
          </div>
        </div>

        <div className="border-t border-border">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-6 lg:px-12">
            <p>© 2026 BookNest. All rights reserved.</p>
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {legalLinks.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="transition-colors hover:text-primary">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}