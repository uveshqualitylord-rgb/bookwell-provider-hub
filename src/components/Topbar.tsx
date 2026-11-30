'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, ChevronDown, LogOut, User } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import { useAuth } from '@/contexts/AuthContext';
import { clearStore } from '@/lib/mockStore';
import { Button } from '@/components/ui/button';

interface TopbarProps {
  onOpenMobileNav: () => void;
  userName: string;
  userRole: string;
  userImage: string;
  userAlt: string;
}

export default function Topbar({
  onOpenMobileNav,
  userName,
  userRole,
  userImage,
  userAlt,
}: TopbarProps) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSignOut = async () => {
    setMenuOpen(false);
    try {
      await signOut();
    } finally {
      clearStore();
      router.replace('/sign-up-login-screen');
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:px-8 2xl:px-12">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onOpenMobileNav}
        aria-label="Open navigation"
        className="text-foreground lg:hidden"
      >
        <Menu size={20} />
      </Button>

      <div className="ml-auto flex items-center gap-1.5">
        <div className="relative">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setMenuOpen((v) => !v);
            }}
            className="h-auto gap-2 p-1.5 pr-2"
            aria-label="Account menu"
            aria-expanded={menuOpen}
          >
            <AppImage
              src={userImage}
              alt={userAlt}
              width={32}
              height={32}
              className="h-8 w-8 rounded-full object-cover"
            />
            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold leading-tight text-foreground">{userName}</p>
              <p className="text-xs capitalize leading-tight text-muted-foreground">{userRole}</p>
            </div>
            <ChevronDown size={14} className="hidden text-muted-foreground sm:block" />
          </Button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-md border border-border bg-card p-1.5 shadow-xl animate-pop-in">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMenuOpen(false);
                  router.push(
                    userRole === 'provider' ?'/provider-dashboard/availability'
                      : userRole === 'admin' ?'/admin-dashboard/users' :'/customer-dashboard/profile'
                  );
                }}
                className="w-full justify-start text-card-foreground"
              >
                <User size={15} /> Profile
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut size={15} /> Sign out
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}