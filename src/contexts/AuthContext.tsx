'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import type { Session, User } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { createClient } from '@/lib/supabase/client';
import { createRecoveryClient } from '@/lib/supabase/recovery';
import { linkCurrentLegacyUser } from '@/lib/auth.functions';
import { buildSignupMetadata, postLoginPath, type RequestedAccountType } from '@/lib/auth-policy';
import type { Role } from '@/lib/mockData';

type ProfileRow = Database['public']['Tables']['user_profiles']['Row'];
export type AppProfile = ProfileRow & { role: Role };
type ProfilePatch = Partial<Pick<ProfileRow, 'full_name' | 'phone' | 'city' | 'zip' | 'bio' | 'avatar_url' | 'avatar_alt'>>;
type AuthContextValue = {
  user: User | null;
  session: Session | null;
  profile: AppProfile | null;
  role: Role | null;
  loading: boolean;
  profileLoading: boolean;
  signUp: (email: string, password: string, metadata?: { fullName?: string; requestedRole?: RequestedAccountType; avatarUrl?: string }) => Promise<Awaited<ReturnType<ReturnType<typeof createClient>['auth']['signUp']>>['data']>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  updateProfile: (patch: ProfilePatch) => Promise<AppProfile>;
  refreshProfile: () => Promise<AppProfile | null>;
  getCurrentUser: () => Promise<User | null>;
  isEmailVerified: () => boolean;
  getUserProfile: () => Promise<AppProfile | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = createClient();
  const navigate = useNavigate();
  const linkLegacyUser = useServerFn(linkCurrentLegacyUser);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AppProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
      if (!nextSession) {
        setProfile(null);
        setProfileLoading(false);
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
      setProfileLoading(false);
    });

    return () => authListener.subscription.unsubscribe();
  }, [supabase]);

  const refreshProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      const authenticatedUser = authData.user;
      if (authError || !authenticatedUser?.id) {
        setProfile(null);
        return null;
      }

      let profileIdResult = await supabase.rpc('current_profile_id');
      if (profileIdResult.error) throw profileIdResult.error;
      let profileId = profileIdResult.data ?? authenticatedUser.id;
      let profileResult = await supabase.from('user_profiles').select('*').eq('id', profileId).maybeSingle();
      if (profileResult.error) throw profileResult.error;

      if (!profileResult.data) {
        const linked = await linkLegacyUser();
        if (linked.ok && linked.linked) {
          profileIdResult = await supabase.rpc('current_profile_id');
          if (profileIdResult.error) throw profileIdResult.error;
          profileId = profileIdResult.data ?? authenticatedUser.id;
          profileResult = await supabase.from('user_profiles').select('*').eq('id', profileId).maybeSingle();
          if (profileResult.error) throw profileResult.error;
        }
      }

      if (!profileResult.data) {
        setProfile(null);
        return null;
      }

      const { data: roleValue, error: roleError } = await supabase.rpc('current_app_role');
      if (roleError) throw roleError;
      const nextProfile: AppProfile = {
        ...profileResult.data,
        role: (roleValue ?? 'customer') as Role,
      };
      setProfile(nextProfile);
      return nextProfile;
    } catch {
      setProfile(null);
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, [linkLegacyUser, supabase]);

  useEffect(() => {
    if (loading) return;
    if (!user?.id) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    void refreshProfile();
  }, [loading, refreshProfile, user?.id]);

  useEffect(() => {
    if (!user || loading || profileLoading || !profile || typeof window === 'undefined') return;
    try {
      if (window.sessionStorage.getItem('booknest:oauth-return') !== '1') return;
      window.sessionStorage.removeItem('booknest:oauth-return');
      void navigate({ to: postLoginPath(profile.role, profile.status) as never, replace: true });
    } catch {
      // Storage may be unavailable in restricted browser contexts.
    }
  }, [loading, navigate, profile, profileLoading, user]);

  const signUp: AuthContextValue['signUp'] = async (email, password, metadata = {}) => {
    const signupMetadata = buildSignupMetadata(metadata.fullName ?? '', metadata.requestedRole ?? 'customer');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { ...signupMetadata, avatar_url: metadata.avatarUrl ?? '' },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) throw error;
    return data;
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    const { error } = await createRecoveryClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const getCurrentUser = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  };

  const isEmailVerified = () => Boolean(user?.email_confirmed_at);

  const getUserProfile = () => refreshProfile();

  const updateProfile = async (patch: ProfilePatch) => {
    if (!user) throw new Error('Not authenticated');
    const { data: profileId, error: profileIdError } = await supabase.rpc('current_profile_id');
    if (profileIdError || !profileId) throw new Error('Your profile could not be loaded.');
    const { data, error } = await supabase
      .from('user_profiles')
      .update(patch)
      .eq('id', profileId)
      .select()
      .single();
    if (error) throw error;
    const { data: roleValue } = await supabase.rpc('current_app_role');
    const nextProfile: AppProfile = { ...data, role: (roleValue ?? profile?.role ?? 'customer') as Role };
    setProfile(nextProfile);
    return nextProfile;
  };

  const value: AuthContextValue = {
    user,
    session,
    profile,
    role: profile?.role ?? null,
    loading,
    profileLoading,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
    refreshProfile,
    getCurrentUser,
    isEmailVerified,
    getUserProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
