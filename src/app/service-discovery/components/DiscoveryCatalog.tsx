'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SearchX } from 'lucide-react';
import { useStore } from '@/lib/mockStore';
import DiscoveryToolbar from '@/app/service-discovery/components/DiscoveryToolbar';
import DiscoveryFilters from '@/app/service-discovery/components/DiscoveryFilters';
import ServiceCard from '@/app/service-discovery/components/ServiceCard';
import ServiceCardSkeleton from '@/app/service-discovery/components/ServiceCardSkeleton';
import DiscoveryPagination from '@/app/service-discovery/components/DiscoveryPagination';
import EmptyState from '@/components/ui/EmptyState';

export type SortKey = 'rating' | 'price-asc' | 'price-desc' | 'reviews';

const PAGE_SIZE = 6;

export default function DiscoveryCatalog() {
  const { services: allServices, categories: dbCategories, ready } = useStore();
  const searchParams = useSearchParams();
  const requestedCategory = searchParams.get('category');
  const categories = useMemo(() => ['All', ...dbCategories], [dbCategories]);
  const services = useMemo(
    () => allServices.filter((s) => s.active !== false && s.moderation !== 'Hidden'),
    [allServices]
  );
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(1000);
  const [minRating, setMinRating] = useState(0);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('rating');
  const [page, setPage] = useState(1);
  const loading = !ready;

  useEffect(() => {
    if (requestedCategory && categories.includes(requestedCategory)) {
      setCategory(requestedCategory);
      setPage(1);
    }
  }, [requestedCategory, categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = services.filter((s) => {
      if (category !== 'All' && s.category !== category) return false;
      if (s.price > maxPrice) return false;
      if (s.rating < minRating) return false;
      if (onlineOnly && s.location !== 'Online') return false;
      if (
        q &&
        !(
          s.title.toLowerCase().includes(q) ||
          s.providerName.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
        )
      )
        return false;
      return true;
    });
    const sorted = [...list];
    if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'reviews') sorted.sort((a, b) => b.reviewCount - a.reviewCount);
    return sorted;
  }, [services, query, category, maxPrice, minRating, onlineOnly, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setQuery('');
    setCategory('All');
    setMaxPrice(1000);
    setMinRating(0);
    setOnlineOnly(false);
    setPage(1);
  };

  const handle = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  return (
    <section className="mx-auto w-full max-w-screen-2xl px-4 py-8 lg:px-8 xl:px-10 2xl:px-16">
      <DiscoveryToolbar
        query={query}
        onQuery={handle(setQuery)}
        sort={sort}
        onSort={handle(setSort)}
        categories={categories}
        category={category}
        onCategory={handle(setCategory)}
        resultCount={filtered.length}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <DiscoveryFilters
          maxPrice={maxPrice}
          onMaxPrice={handle(setMaxPrice)}
          minRating={minRating}
          onMinRating={handle(setMinRating)}
          onlineOnly={onlineOnly}
          onOnlineOnly={handle(setOnlineOnly)}
          onReset={resetFilters}
        />

        <div>
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: PAGE_SIZE }, (_, i) => (
                <ServiceCardSkeleton key={`sk-${i + 1}`} />
              ))}
            </div>
          ) : services.length === 0 ? (
            <EmptyState
              icon={<SearchX size={26} />}
              title="No services listed yet"
              description="Providers haven't published any services yet. Check back soon."
            />
          ) : pageItems.length === 0 ? (
            <EmptyState
              icon={<SearchX size={26} />}
              title="No services match those filters"
              description="Try widening the price range, lowering the minimum rating, or clearing the category to see more providers."
              actionLabel="Clear all filters"
              onAction={resetFilters}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 animate-fade-in">
              {pageItems.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
          )}

          {!loading && filtered.length > 0 && (
            <DiscoveryPagination
              page={safePage}
              totalPages={totalPages}
              total={filtered.length}
              pageSize={PAGE_SIZE}
              onPage={setPage}
            />
          )}
        </div>
      </div>
    </section>
  );
}