import React from 'react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import ProviderProfileView from '@/app/providers/[id]/components/ProviderProfileView';

export default async function ProviderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader activeId="nav-discover" />
      <ProviderProfileView providerId={id} />
      <PublicFooter />
    </div>
  );
}
