import React from 'react';
import DetailShell from '@/components/DetailShell';
import UserDetailView from '@/app/users/[id]/components/UserDetailView';

export default function UserDetailPage() {
  return (
    <DetailShell defaultRole="admin" navActiveId="a-users">
      <UserDetailView />
    </DetailShell>
  );
}
