import React from 'react';
import type { PaymentStatus } from '@/lib/mockData';

const styles: Record<PaymentStatus, string> = {
  Paid: 'bg-success/10 text-success',
  Unpaid: 'bg-warning/10 text-warning',
  Failed: 'bg-destructive/10 text-destructive',
  'Pay at venue': 'bg-muted text-muted-foreground',
  Refunded: 'bg-info/10 text-info',
};

interface PaymentBadgeProps {
  status: PaymentStatus;
  className?: string;
}

export default function PaymentBadge({ status, className = '' }: PaymentBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${styles[status] ?? styles['Pay at venue']} ${className}`}
    >
      {status}
    </span>
  );
}
