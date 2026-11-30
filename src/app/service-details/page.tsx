import React from 'react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import ServiceDetailsView from '@/app/service-details/components/ServiceDetailsView';

export default function ServiceDetailsPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader activeId="nav-discover" />
      <ServiceDetailsView />
      <PublicFooter />
    </div>
  );
}