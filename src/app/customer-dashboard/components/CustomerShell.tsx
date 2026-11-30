'use client';

import React from 'react';
import AppLayout from '@/components/AppLayout';
import { customerNav } from '@/lib/navConfig';
import CustomerDashboardContent from '@/app/customer-dashboard/components/CustomerDashboardContent';
import CustomerSectionContent from '@/app/customer-dashboard/components/CustomerSectionContent';
import { useAuth } from '@/contexts/AuthContext';
import noImageAsset from '@/assets/no_image.png.asset.json';

export type CustomerSection = 'overview' | 'bookings' | 'messages' | 'reviews' | 'profile';

const navIdBySection: Record<CustomerSection, string> = {
  overview: 'c-overview',
  bookings: 'c-bookings',
  messages: 'c-messages',
  reviews: 'c-reviews',
  profile: 'c-profile',
};

export default function CustomerShell({ section = 'overview' }: { section?: CustomerSection }) {
  const { profile } = useAuth();
  const since = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    : '';
  return (
    <AppLayout
      navItems={customerNav(navIdBySection[section])}
      workspaceLabel="Customer account"
      workspaceSub={since ? `Member since ${since}` : 'BookNest member'}
      userName={profile?.full_name ?? 'Customer'}
      userRole="customer"
      userImage={profile?.avatar_url || noImageAsset.url}
      userAlt={`${profile?.full_name ?? 'Customer'} profile photo`}
    >
      {section === 'overview' ? <CustomerDashboardContent /> : <CustomerSectionContent section={section} />}
    </AppLayout>
  );
}