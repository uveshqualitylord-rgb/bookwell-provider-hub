import React from 'react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import DiscoveryHero from '@/app/service-discovery/components/DiscoveryHero';
import DiscoveryCatalog from '@/app/service-discovery/components/DiscoveryCatalog';

export default function ServiceDiscoveryPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader activeId="nav-discover" />
      <DiscoveryHero />
      <DiscoveryCatalog />
      <PublicFooter />
    </div>
  );
}