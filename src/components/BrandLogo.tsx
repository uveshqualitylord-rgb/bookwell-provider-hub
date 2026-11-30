import React from 'react';
import Link from 'next/link';
import AppLogo from '@/components/ui/AppLogo';

interface BrandLogoProps {
  size?: number;
  hideTextOnMobile?: boolean;
}

export default function BrandLogo({ size = 36, hideTextOnMobile = false }: BrandLogoProps) {
  return (
    <Link href="/service-discovery" className="flex items-center gap-2.5">
      <AppLogo size={size} />
      <span
        className={`text-xl font-extrabold tracking-tight text-primary ${
          hideTextOnMobile ? 'hidden sm:block' : ''
        }`}
      >
        BookNest
      </span>
    </Link>
  );
}