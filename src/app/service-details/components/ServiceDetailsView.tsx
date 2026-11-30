'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronRight, SearchX } from 'lucide-react';
import { useStore } from '@/lib/mockStore';
import ServiceGallery from '@/app/service-details/components/ServiceGallery';
import ServiceSummary from '@/app/service-details/components/ServiceSummary';
import ProviderCard from '@/app/service-details/components/ProviderCard';
import WhatsIncluded from '@/app/service-details/components/WhatsIncluded';
import ReviewsSection from '@/app/service-details/components/ReviewsSection';
import BookingPanel from '@/app/service-details/components/BookingPanel';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';

function Inner() {
  const params = useSearchParams();
  const id = params?.get('id');
  const { services, ready } = useStore();
  const visible = services?.filter((s) => s?.active !== false && s?.moderation !== 'Hidden');
  const service = id ? services?.find((s) => s?.id === id) : visible?.find((s) => s?.featured) ?? visible?.[0];

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 lg:px-8 xl:px-10 2xl:px-16">
        <Skeleton className="h-[420px]" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="mx-auto w-full max-w-screen-2xl px-4 py-12 lg:px-8">
        <EmptyState
          icon={<SearchX size={26} />}
          title="Service not found"
          description="This service is unavailable or no longer listed. Browse other services to find a match."
          actionLabel="Browse services"
          onAction={() => {
            window.location.href = '/service-discovery';
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 lg:px-8 xl:px-10 2xl:px-16">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/service-discovery" className="font-medium transition-colors hover:text-primary">
          Discover
        </Link>
        <ChevronRight size={14} />
        <Link href="/service-discovery" className="font-medium transition-colors hover:text-primary">
          {service?.category}
        </Link>
        <ChevronRight size={14} />
        <span className="truncate font-semibold text-foreground">{service?.title}</span>
      </nav>

      <div className="grid gap-8 xl:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-8">
          <ServiceGallery service={service} />
          <ServiceSummary service={service} />
          <ProviderCard service={service} />
          <WhatsIncluded />
          <ReviewsSection serviceId={service?.id} />
        </div>
        <BookingPanel service={service} />
      </div>
    </div>
  );
}

export default function ServiceDetailsView() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Inner />
    </Suspense>
  );
}