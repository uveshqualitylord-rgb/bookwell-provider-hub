'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import AppLogo from '@/components/ui/AppLogo';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { lovable } from '@/integrations/lovable';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { postLoginPath } from '@/lib/auth-policy';

type Mode = 'login' | 'signup' | 'forgot';

interface AuthFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  accountType: 'customer' | 'provider';
  terms: boolean;
}

export default function AuthFormCard() {
  const router = useRouter();
  const { signIn, signUp, resetPassword, signOut, refreshProfile } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [signupNotice, setSignupNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<AuthFormValues>({
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      accountType: 'customer',
      terms: false,
    },
  });

  const passwordValue = watch('password');
  const accountType = watch('accountType');

  const switchMode = (next: Mode) => {
    setMode(next);
    setFormError(null);
    setResetSent(false);
    setSignupNotice(null);
    reset({
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      accountType: 'customer',
      terms: false,
    });
  };

  const onSubmit = async (values: AuthFormValues) => {
    setFormError(null);
    setLoading(true);
    try {
      if (mode === 'forgot') {
        await resetPassword(values.email);
        setResetSent(true);
        return;
      }

      if (mode === 'signup') {
        const result = await signUp(values.email, values.password, {
          fullName: values.fullName,
          requestedRole: values.accountType,
        });
        if (!result.session) {
          setSignupNotice(
            values.accountType === 'provider'
              ? 'Check your email to confirm your account. Your provider application will then wait for admin approval.'
              : 'Check your email to confirm your account before signing in.'
          );
          return;
        }
        const account = await refreshProfile();
        if (!account) {
          setFormError('Your account profile could not be loaded. Please try signing in again.');
          return;
        }
        router.push(postLoginPath(account.role, account.status));
        return;
      } else {
        await signIn(values.email, values.password);
      }

      const profile = await refreshProfile();

      if (!profile) {
        setFormError('Your account profile could not be loaded. Please try again.');
        return;
      }
      if (profile.status === 'Suspended') {
        await signOut();
        setFormError('This account has been suspended. Contact support for help.');
        return;
      }
      router.push(postLoginPath(profile.role, profile.status));
      router.refresh();
    } catch (err: any) {
      const msg: string = err?.message ?? 'Something went wrong';
      if (/invalid login credentials/i.test(msg)) {
        setFormError('Invalid credentials — check your email and password and try again');
      } else if (/already registered|already been registered/i.test(msg)) {
        setFormError('An account with this email already exists. Try signing in instead.');
      } else {
        setFormError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const continueWith = async (provider: 'google' | 'lovable') => {
    setFormError(null);
    setLoading(true);
    try {
      window.sessionStorage.setItem('booknest:oauth-return', '1');
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;

      const account = await refreshProfile();
      window.sessionStorage.removeItem('booknest:oauth-return');
      if (!account) {
        setFormError('Your account profile could not be loaded. Please try again.');
        return;
      }
      router.push(postLoginPath(account.role, account.status));
    } catch (err: any) {
      window.sessionStorage.removeItem('booknest:oauth-return');
      setFormError(err?.message ?? 'Could not sign in with that provider. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border bg-card px-3.5 py-2.5 text-sm text-card-foreground placeholder:text-muted-foreground transition-shadow focus:outline-none focus:ring-2 focus:ring-ring';

  return (
    <section className="relative flex items-center justify-center px-4 py-10 sm:px-8">
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <AppLogo size={38} />
          <span className="text-xl font-extrabold tracking-tight text-foreground">BookNest</span>
        </div>

        {mode === 'forgot' && (
          <button
            onClick={() => switchMode('login')}
            className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft size={15} /> Back to sign in
          </button>
        )}

        <h2 className="text-2xl font-bold text-foreground">
          {mode === 'login' && 'Welcome back'}
          {mode === 'signup' && 'Create your BookNest account'}
          {mode === 'forgot' && 'Reset your password'}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {mode === 'login' && 'Sign in to manage bookings, availability, or the platform.'}
          {mode === 'signup' && 'Join as a customer to book, or as a provider to start taking appointments.'}
          {mode === 'forgot' && 'Enter your account email and we will send a secure reset link.'}
        </p>

        {mode !== 'forgot' && (
          <div className="mt-6 grid grid-cols-2 rounded-xl bg-muted p-1" role="tablist">
            <button
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-sm font-semibold transition-all duration-150 active:scale-95 ${
                mode === 'login' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              Sign in
            </button>
            <button
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`rounded-lg py-2 text-sm font-semibold transition-all duration-150 active:scale-95 ${
                mode === 'signup' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              Create account
            </button>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive animate-fade-in"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p className="font-medium">{formError}</p>
          </div>
        )}

        {resetSent && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 px-3.5 py-3 text-sm text-success animate-fade-in">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <p className="font-medium">
              Reset link sent. Check your inbox.
            </p>
          </div>
        )}

        {signupNotice && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 px-3.5 py-3 text-sm text-success animate-fade-in">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <p className="font-medium">{signupNotice}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          {mode === 'signup' && (
            <>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold text-foreground">I want to</legend>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`cursor-pointer rounded-xl border p-3 transition-all duration-150 ${
                      accountType === 'customer' ?'border-primary bg-primary/5 ring-1 ring-primary' :'border-input bg-card hover:border-primary/40'
                    }`}
                  >
                    <input
                      type="radio"
                      value="customer"
                      className="sr-only"
                      {...register('accountType')}
                    />
                    <p className="text-sm font-semibold text-card-foreground">Book services</p>
                    <p className="text-xs text-muted-foreground">Customer account</p>
                  </label>
                  <label
                    className={`cursor-pointer rounded-xl border p-3 transition-all duration-150 ${
                      accountType === 'provider' ?'border-primary bg-primary/5 ring-1 ring-primary' :'border-input bg-card hover:border-primary/40'
                    }`}
                  >
                    <input
                      type="radio"
                      value="provider"
                      className="sr-only"
                      {...register('accountType')}
                    />
                    <p className="text-sm font-semibold text-card-foreground">Offer services</p>
                    <p className="text-xs text-muted-foreground">Provider account</p>
                  </label>
                </div>
              </fieldset>

              <div>
                <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-foreground">
                  Full name
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  className={`${inputClass} ${errors.fullName ? 'border-destructive' : 'border-input'}`}
                  {...register('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' },
                  })}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs font-medium text-destructive">{errors.fullName.message}</p>
                )}
              </div>
            </>
          )}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-foreground">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className={`${inputClass} ${errors.email ? 'border-destructive' : 'border-input'}`}
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
              })}
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-destructive">{errors.email.message}</p>
            )}
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-semibold text-foreground">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-primary transition-opacity hover:opacity-80"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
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
          )}

          {mode === 'signup' && (
            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-sm font-semibold text-foreground"
              >
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your password"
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
          )}

          {mode === 'signup' && (
            <div>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                  {...register('terms', { required: 'You must accept the terms to continue' })}
                />
                <span>
                  I agree to the{' '}
                  <a href="/terms" className="font-semibold text-primary hover:underline">
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="/privacy" className="font-semibold text-primary hover:underline">
                    Privacy Policy
                  </a>
                </span>
              </label>
              {errors.terms && (
                <p className="mt-1 text-xs font-medium text-destructive">{errors.terms.message}</p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                {mode === 'login' && 'Signing in…'}
                {mode === 'signup' && 'Creating account…'}
                {mode === 'forgot' && 'Sending link…'}
              </>
            ) : (
              <>
                {mode === 'login' && 'Sign in to BookNest'}
                {mode === 'signup' && 'Create account'}
                {mode === 'forgot' && 'Send reset link'}
              </>
            )}
          </button>
        </form>

        {mode !== 'forgot' && (
          <>
            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                or continue with
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid gap-2">
              <Button
                type="button"
                variant="outline"
                className="google-auth-button h-11 w-full justify-center"
                disabled={loading}
                onClick={() => void continueWith('google')}
              >
                <svg className="google-mark" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                Continue with Google
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-center"
                disabled={loading}
                onClick={() => void continueWith('lovable')}
              >
                <LovableMark />
                Continue with Lovable
              </Button>
            </div>
          </>
        )}

        {mode !== 'forgot' && (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
              className="font-semibold text-primary hover:underline"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>
        )}
      </div>
    </section>
  );
}