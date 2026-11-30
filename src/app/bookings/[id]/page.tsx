import React from 'react';
import DetailShell from '@/components/DetailShell';
import BookingDetailView from '@/app/bookings/[id]/components/BookingDetailView';

export default function BookingDetailPage() {
  return (
    <DetailShell defaultRole="customer">
      <BookingDetailView />
    </DetailShell>
  );
}
