import React, { Suspense } from 'react';
import ResetPasswordForm from '@/app/reset-password/components/ResetPasswordForm';

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
