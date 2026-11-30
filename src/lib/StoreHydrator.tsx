'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { hydrateStore, clearStore, startRealtime, stopRealtime } from '@/lib/mockStore';

// Loads database content into the shared store and re-hydrates whenever the signed-in user changes.
export default function StoreHydrator() {
  const { user, profile, loading, profileLoading } = useAuth();
  const uid = user?.id ?? null;
  const profileId = profile?.id ?? null;
  const role = profile?.role ?? null;

  useEffect(() => {
    if (loading || (uid && profileLoading)) return;
    let active = true;
    clearStore();
    void hydrateStore().then(() => {
      if (active) startRealtime(profileId, role);
    });
    return () => {
      active = false;
      stopRealtime();
    };
  }, [uid, loading, profileId, role, profileLoading]);

  return null;
}
