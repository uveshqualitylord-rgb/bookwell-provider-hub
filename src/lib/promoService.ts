'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface PromoCode {
  id: string;
  code: string;
  providerId: string;
  serviceId: string | null;
  percentOff: number;
  startsAt: string;
  endsAt: string;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
}

export interface PromoPreview {
  ok: boolean;
  reason?: string;
  code?: string;
  percentOff?: number;
  discountAmount?: number;
}

export interface CreatePromoInput {
  code: string;
  providerId: string;
  serviceId: string;
  percentOff: number;
  startsAt: string;
  endsAt: string;
  maxUses: number;
}

function mapPromo(r: any): PromoCode {
  return {
    id: r.id,
    code: r.code,
    providerId: r.provider_id,
    serviceId: r.service_id ?? null,
    percentOff: r.percent_off,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    maxUses: r.max_uses,
    usedCount: r.used_count,
    isActive: r.is_active,
    createdAt: r.created_at,
  };
}

export async function fetchPromoCodes(): Promise<{ rows: PromoCode[]; error?: string }> {
  const supabase = createClient();
  const { data, error } = await supabase.from('promo_codes').select('*').order('created_at', { ascending: false });
  if (error) return { rows: [], error: error.message };
  return { rows: (data ?? []).map(mapPromo) };
}

export function usePromoCodes() {
  const [rows, setRows] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetchPromoCodes();
    setRows(res.rows);
    setError(res.error ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { rows, loading, error, refresh };
}

export async function createPromoCode(input: CreatePromoInput): Promise<{ ok: boolean; reason?: string }> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('admin_create_promo_code', {
    p_code: input.code,
    p_provider_id: input.providerId,
    p_service_id: input.serviceId,
    p_percent_off: input.percentOff,
    p_starts_at: input.startsAt,
    p_ends_at: input.endsAt,
    p_max_uses: input.maxUses,
  });
  if (error) return { ok: false, reason: error.message };
  return data as { ok: boolean; reason?: string };
}

export async function setPromoActive(id: string, isActive: boolean): Promise<{ ok: boolean; reason?: string }> {
  const supabase = createClient();
  const { error } = await supabase.from('promo_codes').update({ is_active: isActive }).eq('id', id);
  if (error) return { ok: false, reason: error.message };
  return { ok: true };
}

export async function deletePromoCode(id: string): Promise<{ ok: boolean; reason?: string }> {
  const supabase = createClient();
  const { error } = await supabase.from('promo_codes').delete().eq('id', id);
  if (error) return { ok: false, reason: error.message };
  return { ok: true };
}

export async function validatePromoCode(code: string, serviceUuid: string, providerUuid?: string): Promise<PromoPreview> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('validate_promo_code', {
    p_code: code,
    p_service_id: serviceUuid,
    ...(providerUuid ? { p_provider_id: providerUuid } : {}),
  });
  if (error) return { ok: false, reason: error.message };
  if (!data || typeof data !== 'object') return { ok: false, reason: 'Promo validation did not return a result.' };
  const res = data as {
    ok?: unknown;
    reason?: unknown;
    code?: unknown;
    percent_off?: unknown;
    discount_amount?: unknown;
  };
  return {
    ok: res.ok === true,
    ...(typeof res.reason === 'string' ? { reason: res.reason } : {}),
    ...(typeof res.code === 'string' ? { code: res.code } : {}),
    ...(typeof res.percent_off === 'number' ? { percentOff: res.percent_off } : {}),
    ...(typeof res.discount_amount === 'number' ? { discountAmount: res.discount_amount } : {}),
  };
}
