'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import AppLogo from '@/components/ui/AppLogo';
import { createRecoveryClient } from '@/lib/supabase/recovery';

interface ResetFormValues {
  password: string;
  confirmPassword: string;
}

export default function ResetPasswordForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState<'checking' | 'ready' | 'invalid'>('checking');

  useEffect(() => {
    let cancelled = false;
    const recovery = createRecoveryClient();

    const establish = async () => {
      const url = new URL(window.location.href);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const query = url.searchParams;

      if (hashParams.get('error') || hashParams.get('error_code') || query.get('error')) {
        return false;
      }

      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      if (accessToken && refreshToken) {
        const { error } = await recovery.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        return !error;
      }

      const tokenHash = query.get('token_hash') ?? hashParams.get('token_hash');
      if (tokenHash) {
        const { error } = await recovery.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash });
        return !error;
      }

      const code = query.get('code');
      if (code) {
        const { error } = await recovery.auth.exchangeCodeForSession(code);
        return !error;
      }

      const { data } = await recovery.auth.getSession();
      return !!data.session;
    };

    establish()
      .then((ok) => {
        if (cancelled) return;
        if (ok) {
          window.history.replaceState(null, '', '/reset-password');
          setStatus('ready');
        } else {
          setStatus('invalid');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('invalid');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetFormValues>({ defaultValues: { password: '', confirmPassword: '' } });

  const passwordValue = watch('password');

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => router.push('/sign-up-login-screen'), 2500);
    return () => clearTimeout(t);
  }, [done, router]);

  const onSubmit = async (values: ResetFormValues) => {
    setFormError(null);
    setSubmitting(true);
    try {
      const recovery = createRecoveryClient();
      const { error } = await recovery.auth.updateUser({ password: values.password });
      if (error) throw error;
      await recovery.auth.signOut();
      setDone(true);
    } catch (err: any) {
      setFormError(err?.message ?? 'Could not update your password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border bg-card px-3.5 py-2.5 text-sm text-card-foreground placeholder:text-muted-foreground transition-shadow focus:outline-none focus:ring-2 focus:ring-ring';

  const showExpired = status === 'invalid';

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 sm:px-8">
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-8 flex items-center gap-2.5">
          <AppLogo size={38} />
          <span className="text-xl font-extrabold tracking-tight text-foreground">BookNest</span>
        </div>

        {status === 'checking' ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 size={17} className="animate-spin" /> Verifying your reset link…
          </div>
        ) : done ? (
          <div>
            <div className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 px-3.5 py-3 text-sm text-success">
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
              <p className="font-medium">
                Password updated. Redirecting you to sign in…
              </p>
            </div>
            <Link
              href="/sign-up-login-screen"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Go to sign in
            </Link>
          </div>
        ) : showExpired ? (
          <div>
            <h2 className="text-2xl font-bold text-foreground">Reset link invalid or expired</h2>
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <p className="font-medium">
                This password reset link is no longer valid. Request a new one from the sign in page.
              </p>
            </div>
            <Link
              href="/sign-up-login-screen"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft size={15} /> Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-bold text-foreground">Set a new password</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Choose a new password for your BookNest account.
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive animate-fade-in"
              >
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <p className="font-medium">{formError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-foreground">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className={`${inputClass} pr-11 ${errors.password ? 'border-destructive' : 'border-input'}`}
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 8, message: 'Password must be at least 8 characters' },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-destructive">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  Confirm new password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat your new password"
                  className={`${inputClass} ${errors.confirmPassword ? 'border-destructive' : 'border-input'}`}
                  {...register('confirmPassword', {
                    required: 'Please confirm your password',
                    validate: (v) => v === passwordValue || 'Passwords do not match',
                  })}
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs font-medium text-destructive">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" /> Updating password…
                  </>
                ) : (
                  'Update password'
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
