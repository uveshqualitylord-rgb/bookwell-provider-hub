import React from 'react';
import DetailShell from '@/components/DetailShell';
import ReceiptView from '@/app/bookings/[id]/receipt/components/ReceiptView';

export default function BookingReceiptPage() {
  return (
    <DetailShell defaultRole="customer">
      <ReceiptView />
    </DetailShell>
  );
}
