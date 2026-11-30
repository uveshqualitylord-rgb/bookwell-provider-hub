import { CalendarCheck2, ShieldCheck, Star } from 'lucide-react';
import AppLogo from '@/components/ui/AppLogo';
import AppImage from '@/components/ui/AppImage';
import heroAsset from '@/assets/hero.png.asset.json';

const highlights = [
  { id: 'hl-1', icon: <CalendarCheck2 size={18} />, title: 'Real open slots', body: 'Book from the times providers make available.' },
  { id: 'hl-2', icon: <ShieldCheck size={18} />, title: 'Reviewed providers', body: 'Provider accounts are checked before services go live.' },
  { id: 'hl-3', icon: <Star size={18} />, title: 'Verified reviews', body: 'Only completed appointments can be reviewed.' },
];

export default function AuthBrandPanel() {
  return (
    <section className="relative hidden min-h-screen overflow-hidden bg-foreground lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <AppImage
        src={heroAsset.url}
        alt="A local service professional preparing a calm treatment space"
        fill
        priority
        sizes="50vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-foreground/70" aria-hidden="true" />
      <div className="relative z-10 flex items-center gap-3">
        <AppLogo size={44} />
        <span className="text-2xl font-extrabold text-background">BookNest</span>
      </div>
      <div className="relative z-10 max-w-xl text-background">
        <h1 className="font-display text-4xl leading-tight xl:text-5xl">
          Book the right person, at the right time.
        </h1>
        <p className="mt-5 max-w-md text-base text-background/80">
          Browse trusted local providers, pick an open time, and manage appointments in one place.
        </p>
        <ul className="mt-10 space-y-5">
          {highlights.map((item) => (
            <li key={item.id} className="flex gap-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-sm text-background/75">{item.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative z-10" />
    </section>
  );
}
