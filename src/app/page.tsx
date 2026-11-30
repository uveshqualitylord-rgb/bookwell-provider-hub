'use client';

import React, { useEffect } from 'react';
import LandingHeader from '@/app/components/landing/LandingHeader';
import LandingHero from '@/app/components/landing/LandingHero';
import LandingCategories from '@/app/components/landing/LandingCategories';
import LandingBento from '@/app/components/landing/LandingBento';
import LandingCta from '@/app/components/landing/LandingCta';

export default function Page() {
  useEffect(() => {
    const { search, hash } = window.location;
    const params = new URLSearchParams(search);
    const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
    const isRecovery =
      hashParams?.get('type') === 'recovery' ||
      !!hashParams?.get('access_token') ||
      params?.get('type') === 'recovery' ||
      !!params?.get('token_hash') ||
      (params?.get('code') && !hashParams?.get('error')) ||
      hashParams?.get('error_code') === 'otp_expired';
    if (isRecovery) {
      window.location?.replace(`/reset-password${search}${hash}`);
    }
  }, []);

  return (
    <div className="landing-theme min-h-screen bg-background text-foreground">
      <LandingHeader />
      <main>
        <LandingHero />
        <LandingCategories />
        <LandingBento />
        <LandingCta />
      </main>
    </div>
  );
}