'use client';

import React from 'react';
import AppLayout from '@/components/AppLayout';
import { adminNav } from '@/lib/navConfig';
import AdminDashboardContent from '@/app/admin-dashboard/components/AdminDashboardContent';
import AdminSectionContent from '@/app/admin-dashboard/components/AdminSectionContent';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/lib/mockStore';
import noImageAsset from '@/assets/no_image.png.asset.json';

export type AdminSection = 'overview' | 'bookings' | 'messages' | 'refunds' | 'approvals' | 'users' | 'services' | 'promo-codes' | 'audit-log';

const navIdBySection: Record<AdminSection, string> = {
  overview: 'a-overview',
  bookings: 'a-bookings',
  messages: 'a-messages',
  refunds: 'a-refunds',
  approvals: 'a-approvals',
  users: 'a-users',
  services: 'a-services',
  'promo-codes': 'a-promo',
  'audit-log': 'a-audit',
};

export default function AdminShell({ section = 'overview' }: { section?: AdminSection }) {
  const { profile } = useAuth();
  const { users, cases } = useStore();
  const pending = users.filter((u) => u.status === 'Pending Approval').length;
  const openCases = cases.filter((c) => c.kind === 'refund_request' && (c.status === 'Pending Review' || c.status === 'Provider Responded')).length;
  return (
    <AppLayout
      navItems={adminNav(navIdBySection[section]).map((i) => {
        const badge = i.id === 'a-approvals' ? pending : i.id === 'a-refunds' ? openCases : 0;
        return badge > 0 ? { ...i, badge } : i;
      })}
      workspaceLabel="Platform admin"
      workspaceSub="BookNest Ops"
      userName={profile?.full_name ?? 'Admin'}
      userRole="admin"
      userImage={profile?.avatar_url || noImageAsset.url}
      userAlt={`${profile?.full_name ?? 'Admin'} profile photo`}
    >
      {section === 'overview' ? <AdminDashboardContent /> : <AdminSectionContent section={section} />}
    </AppLayout>
  );
}