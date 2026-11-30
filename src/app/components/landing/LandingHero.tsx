import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AppImage from '@/components/ui/AppImage';
import heroAsset from '@/assets/hero.png.asset.json';

export default function LandingHero() {
  return (
    <section className="relative isolate min-h-[480px] overflow-hidden border-b border-border lg:min-h-[540px]">
      <div className="absolute inset-0">
        <AppImage
          src={heroAsset.url}
          alt="A local service professional preparing a calm treatment space"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </div>
      <div className="absolute inset-0 bg-foreground/55" aria-hidden="true" />
      <div className="relative z-10 mx-auto flex min-h-[480px] w-full max-w-[1280px] items-center px-4 py-14 md:px-6 lg:min-h-[540px] lg:px-12">
        <div className="max-w-3xl text-background">
          <p className="inline-flex items-center gap-2 rounded-full border border-background/35 bg-background/10 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
            <ShieldCheck size={14} /> Trusted local providers
          </p>
          <h1 className="mt-6 max-w-3xl font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">
            Book local services at a time that works.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-background/85 sm:text-lg">
            Find massage therapists, tutors, cleaners, and more. Compare real availability and book without the phone tag.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/service-discovery">
                Browse services <ArrowRight size={16} />
              </Link>
            </Button>
            <Link
              href="/sign-up-login-screen"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-background/55 px-5 text-sm font-semibold text-background transition-colors hover:bg-background/10"
            >
              Create an account
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-background/85">
            <li>No double-bookings</li>
            <li>Provider approval</li>
            <li>Free to browse</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
