import React from 'react';
import Link from 'next/link';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';

export interface LegalSection {
  id: string;
  heading: string;
  body: string[];
}

interface LegalPageProps {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  other: { href: string; label: string };
}

export default function LegalPage({ title, updated, intro, sections, other }: LegalPageProps) {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto w-full max-w-screen-lg px-4 py-10 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Legal</p>
        <h1 className="font-display mt-2 text-4xl text-foreground">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>
        <p className="mt-6 text-base leading-relaxed text-foreground">{intro}</p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
          <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">On this page</p>
            <ul className="space-y-1.5">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                    {s.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="space-y-8">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24 rounded-2xl border border-border bg-card p-6">
                <h2 className="text-lg font-bold text-card-foreground">{s.heading}</h2>
                <div className="mt-3 space-y-3">
                  {s.body.map((p, i) => (
                    <p key={`${s.id}-${i}`} className="text-sm leading-relaxed text-card-foreground">
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            ))}
            <p className="text-sm text-muted-foreground">
              Questions? Email <a className="font-semibold text-primary hover:underline" href="mailto:legal@booknest.app">legal@booknest.app</a>. See also our{' '}
              <Link href={other.href} className="font-semibold text-primary hover:underline">{other.label}</Link>.
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
