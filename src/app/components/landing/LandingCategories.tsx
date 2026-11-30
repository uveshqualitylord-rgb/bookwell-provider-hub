import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import massageAsset from '@/assets/category-massage.png.asset.json';
import cleaningAsset from '@/assets/category-cleaning.png.asset.json';
import tutoringAsset from '@/assets/category-tutoring.png.asset.json';
import trainingAsset from '@/assets/category-training.png.asset.json';
import beautyAsset from '@/assets/category-beauty.png.asset.json';
import petsAsset from '@/assets/category-pets.png.asset.json';

const tiles = [
  { id: 'massage', name: 'Massage & Spa', blurb: 'Deep tissue, sports, and relaxation', image: massageAsset.url },
  { id: 'cleaning', name: 'Home Cleaning', blurb: 'Recurring or one-off visits', image: cleaningAsset.url },
  { id: 'tutoring', name: 'Tutoring', blurb: 'Math, languages, and test prep', image: tutoringAsset.url },
  { id: 'training', name: 'Personal Training', blurb: 'One-to-one sessions, gym or home', image: trainingAsset.url },
  { id: 'beauty', name: 'Hair & Beauty', blurb: 'Cuts, color, and styling', image: beautyAsset.url },
  { id: 'pets', name: 'Pet Care', blurb: 'Walking, grooming, and visits', image: petsAsset.url },
];

export default function LandingCategories() {
  return (
    <section id="categories" className="scroll-mt-20 py-14 lg:py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Explore services</p>
            <h2 className="mt-3 max-w-2xl text-3xl leading-tight text-foreground lg:text-4xl">
              Find a local pro for what matters today.
            </h2>
          </div>
          <Link
            href="/service-discovery"
            className="group inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            View all services <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((tile) => (
            <Link
              key={tile.id}
              href={`/service-discovery?category=${encodeURIComponent(tile.name)}`}
              className="group landing-card overflow-hidden rounded-lg border border-border bg-card"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                <AppImage
                  src={tile.image}
                  alt={tile.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex items-start justify-between gap-3 p-4">
                <div>
                  <h3 className="text-lg font-bold text-card-foreground">{tile.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{tile.blurb}</p>
                </div>
                <ArrowUpRight size={17} className="mt-1 shrink-0 text-muted-foreground" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
