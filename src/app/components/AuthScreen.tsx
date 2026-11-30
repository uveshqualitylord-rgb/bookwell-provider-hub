import React from 'react';
import AuthBrandPanel from '@/app/components/AuthBrandPanel';
import AuthFormCard from '@/app/components/AuthFormCard';

export default function AuthScreen() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <AuthBrandPanel />
      <AuthFormCard />
    </div>
  );
}