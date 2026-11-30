'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, Save, Camera } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import Toggle from '@/components/ui/Toggle';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';
import noImageAsset from '@/assets/no_image.png.asset.json';

interface ProfileValues {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  zip: string;
  bio: string;
}

export default function ProfileForm() {
  const toast = useToast();
  const { profile, updateProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [emailReminders, setEmailReminders] = useState(true);
  const [smsReminders, setSmsReminders] = useState(true);
  const [marketing, setMarketing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty }
  } = useForm<ProfileValues>({
    defaultValues: {
      fullName: profile?.full_name ?? '',
      email: profile?.email ?? '',
      phone: profile?.phone ?? '',
      city: profile?.city ?? '',
      zip: profile?.zip ?? '',
      bio: profile?.bio ?? ''
    },
    values: {
      fullName: profile?.full_name ?? '',
      email: profile?.email ?? '',
      phone: profile?.phone ?? '',
      city: profile?.city ?? '',
      zip: profile?.zip ?? '',
      bio: profile?.bio ?? ''
    }
  });

  const onSubmit = async (values: ProfileValues) => {
    setSaving(true);
    try {
      await updateProfile({
        full_name: values.fullName,
        phone: values.phone,
        city: values.city,
        zip: values.zip,
        bio: values.bio
      });
      reset(values);
      toast.push('success', 'Profile saved');
    } catch (e: any) {
      toast.push('error', e?.message ?? 'Could not save your profile');
    } finally {
      setSaving(false);
    }
  };

  const input =
  'w-full rounded-lg border bg-card px-3.5 py-2.5 text-sm text-card-foreground placeholder:text-muted-foreground transition-shadow focus:outline-none focus:ring-2 focus:ring-ring';

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-bold text-card-foreground">Profile &amp; notifications</h2>
        <p className="text-xs text-muted-foreground">
          Providers see your name, city and notes when you book.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-8 p-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="relative">
                <AppImage
                  src={profile?.avatar_url || noImageAsset.url}
                  alt={`${profile?.full_name ?? 'Your'} profile photo`}
                  width={72}
                  height={72}
                  className="h-[72px] w-[72px] rounded-2xl object-cover" />
                
                <button
                  type="button"
                  aria-label="Change profile photo"
                  className="absolute -bottom-1.5 -right-1.5 rounded-full border-2 border-card bg-primary p-1.5 text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95">
                  
                  <Camera size={12} />
                </button>
              </div>
              <div>
                <p className="text-sm font-bold text-card-foreground">Profile photo</p>
                <p className="text-xs text-muted-foreground">JPG or PNG, at least 400×400px.</p>
              </div>
            </div>

            <div className="gridgap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pf-name" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                  Full name
                </label>
                <input
                  id="pf-name"
                  type="text"
                  className={`${input} ${errors.fullName ? 'border-destructive' : 'border-input'}`}
                  {...register('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' }
                  })} />
                
                {errors.fullName &&
                <p className="mt-1 text-xs font-medium text-destructive">{errors.fullName.message}</p>
                }
              </div>
              <div>
                <label htmlFor="pf-email" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                  Email address
                </label>
                <input
                  id="pf-email"
                  type="email"
                  readOnly
                  title="Your sign-in email cannot be changed here"
                  className={`${input} ${errors.email ? 'border-destructive' : 'border-input'} cursor-not-allowed opacity-70`}
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' }
                  })} />
                
                {errors.email &&
                <p className="mt-1 text-xs font-medium text-destructive">{errors.email.message}</p>
                }
              </div>
              <div>
                <label htmlFor="pf-phone" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                  Mobile number
                </label>
                <p className="mb-1.5 text-xs text-muted-foreground">Used for appointment reminders only.</p>
                <input
                  id="pf-phone"
                  type="tel"
                  className={`${input} ${errors.phone ? 'border-destructive' : 'border-input'}`}
                  {...register('phone', {
                    required: 'Phone number is required',
                    pattern: { value: /^[\d\s()+-]{10,}$/, message: 'Enter a valid phone number' }
                  })} />
                
                {errors.phone &&
                <p className="mt-1 text-xs font-medium text-destructive">{errors.phone.message}</p>
                }
              </div>
              <div className="grid grid-cols-[1fr_110px] gap-3">
                <div>
                  <label htmlFor="pf-city" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                    City
                  </label>
                  <p className="mb-1.5 text-xs text-muted-foreground">For nearby results.</p>
                  <input
                    id="pf-city"
                    type="text"
                    className={`${input} border-input`}
                    {...register('city')} />
                  
                </div>
                <div>
                  <label htmlFor="pf-zip" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                    ZIP
                  </label>
                  <p className="mb-1.5 text-xs text-transparent select-none">.</p>
                  <input
                    id="pf-zip"
                    type="text"
                    inputMode="numeric"
                    className={`${input} ${errors.zip ? 'border-destructive' : 'border-input'}`}
                    {...register('zip', {
                      pattern: { value: /^\d{5}$/, message: '5 digits' }
                    })} />
                  
                  {errors.zip &&
                  <p className="mt-1 text-xs font-medium text-destructive">{errors.zip.message}</p>
                  }
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="pf-bio" className="mb-1.5 block text-sm font-semibold text-card-foreground">
                About you
              </label>
              <p className="mb-1.5 text-xs text-muted-foreground">
                Shared with providers you book — mention injuries or preferences.
              </p>
              <textarea
                id="pf-bio"
                rows={3}
                maxLength={240}
                className={`${input} resize-none border-input`}
                {...register('bio', { maxLength: { value: 240, message: 'Keep it under 240 characters' } })} />
              
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-bold text-card-foreground">Reminders &amp; updates</p>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-card-foreground">Email reminders</p>
                <p className="text-xs text-muted-foreground">24h and 1h before each appointment</p>
              </div>
              <Toggle checked={emailReminders} onChange={setEmailReminders} label="Email reminders" />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-card-foreground">SMS reminders</p>
                <p className="text-xs text-muted-foreground">Text 1 hour before you start</p>
              </div>
              <Toggle checked={smsReminders} onChange={setSmsReminders} label="SMS reminders" />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-card-foreground">Offers &amp; new providers</p>
                <p className="text-xs text-muted-foreground">At most one email per week</p>
              </div>
              <Toggle checked={marketing} onChange={setMarketing} label="Marketing emails" />
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-3 rounded-b-2xl border-t border-border bg-card/95 px-5 py-3 backdrop-blur">
          <p className="text-xs font-medium text-muted-foreground">
            {isDirty ?
            <span className="flex items-center gap-1.5 text-warning">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-warning" /> Unsaved changes
              </span> :

            'All changes saved'
            }
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!isDirty || saving}
              onClick={() => reset()}
              className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:cursor-not-allowed disabled:opacity-50">
              
              Discard
            </button>
            <button
              type="submit"
              disabled={!isDirty || saving}
              className="flex min-w-[140px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60">
              
              {saving ?
              <>
                  <Loader2 size={15} className="animate-spin" /> Saving…
                </> :

              <>
                  <Save size={15} /> Save profile
                </>
              }
            </button>
          </div>
        </div>
      </form>
    </section>);

}