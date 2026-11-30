'use client';

import { useSyncExternalStore } from 'react';
import { createClient } from '@/lib/supabase/client';
import noImageAsset from '@/assets/no_image.png.asset.json';
import type { Database } from '@/integrations/supabase/types';
import type {
  AdminUser,
  Booking,
  BookingCase,
  BookingStatus,
  Provider,
  Role,
  RescheduleRequest,
  Review,
  Service,
} from '@/lib/mockData';

// Supabase-backed shared store. The synchronous hook API (useStore) is kept so screens keep working;
// data is hydrated from the database and mutations call RPCs / tables, then refresh the snapshot.

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  actorRole: 'admin' | 'provider' | 'customer' | 'system';
  action: string;
  target: string;
  category: 'User' | 'Provider' | 'Booking' | 'Service' | 'Security' | 'Settings';
  severity: 'info' | 'warning' | 'critical';
  ip: string;
}

export interface Reservation {
  providerId: string;
  dateKey: string;
  time: string;
  bookingId: string;
}

export interface AvailabilityRule {
  dayOfWeek: number;
  enabled: boolean;
  start: string;
  end: string;
}

export interface ReportedItem {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: 'Open' | 'Resolved' | 'Dismissed';
  createdAt: string;
}

export interface ChartPoint {
  day: string;
  bookings: number;
  cancelled: number;
}

export interface CategoryPoint {
  category: string;
  bookings: number;
}

export interface MyProviderInfo {
  uuid: string;
  code: string;
  bufferMinutes: number;
}

interface StoreState {
  ready: boolean;
  error: string | null;
  users: AdminUser[];
  bookings: Booking[];
  audit: AuditEntry[];
  reservations: Reservation[];
  services: Service[];
  providers: Provider[];
  reviews: Review[];
  categories: string[];
  reports: ReportedItem[];
  availability: Record<string, AvailabilityRule[]>;
  dailyBookings: ChartPoint[];
  categoryVolume: CategoryPoint[];
  myProvider: MyProviderInfo | null;
  cases: BookingCase[];
  reschedules: RescheduleRequest[];
}

const EMPTY: StoreState = {
  ready: false,
  error: null,
  users: [],
  bookings: [],
  audit: [],
  reservations: [],
  services: [],
  providers: [],
  reviews: [],
  categories: [],
  reports: [],
  availability: {},
  dailyBookings: [],
  categoryVolume: [],
  myProvider: null,
  cases: [],
  reschedules: [],
};

let state: StoreState = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function setState(patch: Partial<StoreState>) {
  state = { ...state, ...patch };
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot() {
  return state;
}

export function useStore(): StoreState {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

// ---------- formatting helpers ----------
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtDateKey(key: string): string {
  const parts = key.split('-').map(Number);
  const y = parts[0] ?? 0;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const dt = new Date(y, m - 1, d);
  return `${WEEKDAYS[dt.getDay()] ?? ''}, ${MONTHS[m - 1] ?? ''} ${d}, ${y}`;
}

function fmtShort(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${h12}:${mm} ${ap}`;
}

function fmtJoined(iso: string): string {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

const FALLBACK_IMG = noImageAsset.url;

// ---------- row mappers (snake_case -> camelCase) ----------
function mapProvider(r: any): Provider {
  return {
    id: r.code,
    uuid: r.id,
    userId: r.user_id ?? undefined,
    name: r.name,
    headline: r.headline,
    business: r.business,
    location: r.location,
    image: r.image_url || FALLBACK_IMG,
    alt: r.image_alt || `${r.name} profile photo`,
    rating: Number(r.rating ?? 0),
    reviewCount: r.review_count ?? 0,
    yearsExperience: r.years_experience ?? 0,
    bookingsDone: r.bookings_done ?? 0,
    replyMinutes: r.reply_minutes ?? 30,
    bio: r.bio,
    categories: r.categories ?? [],
    workDays: r.work_days ?? [],
  };
}

function mapService(r: any, provById: Map<string, Provider>): Service {
  const p = provById.get(r.provider_id);
  return {
    id: r.code,
    uuid: r.id,
    title: r.title,
    category: r.category,
    providerId: p?.id ?? '',
    providerUuid: r.provider_id,
    providerName: p?.name ?? 'Provider',
    providerImage: p?.image ?? FALLBACK_IMG,
    providerAlt: p?.alt ?? 'Provider photo',
    image: r.image_url || FALLBACK_IMG,
    alt: r.image_alt || r.title,
    price: Number(r.price ?? 0),
    durationMin: r.duration_min ?? 60,
    rating: Number(r.rating ?? 0),
    reviewCount: r.review_count ?? 0,
    nextAvailable: r.next_available || 'See calendar',
    location: r.location,
    featured: r.featured,
    tags: r.tags ?? [],
    description: r.description,
    active: r.is_active,
    moderation: r.moderation,
    flagReason: r.flag_reason,
  };
}

function mapBooking(r: any, svcByUuid: Map<string, Service>, provByUuid: Map<string, Provider>): Booking {
  const s = svcByUuid.get(r.service_id);
  const p = provByUuid.get(r.provider_id);
  return {
    id: r.code,
    uuid: r.id,
    serviceId: s?.id ?? '',
    serviceTitle: s?.title ?? 'Service',
    ...(p?.id ? { providerId: p.id } : {}),
    providerName: p?.name ?? 'Provider',
    customerName: r.customer_name,
    customerEmail: r.customer_email,
    date: fmtDateKey(r.slot_date),
    ...(r.slot_date ? { dateKey: r.slot_date } : {}),
    time: r.slot_time,
    durationMin: r.duration_min,
    price: Number(r.price ?? 0),
    bookingFee: Number(r.booking_fee ?? 0),
    ...(r.amount_paid != null ? { amountPaid: Number(r.amount_paid) } : {}),
    ...(r.promo_code ? { promoCode: r.promo_code } : {}),
    discountAmount: Number(r.discount_amount ?? 0),
    status: r.status as BookingStatus,
    payment: r.payment,
    reviewed: r.reviewed,
    refundState: (r.refund_state ?? 'none') as NonNullable<Booking['refundState']>,
    refundAmount: Number(r.refund_amount ?? 0),
    refundPercent: Number(r.refund_percent ?? 0),
    ...(r.cancel_reason ? { cancelReason: r.cancel_reason } : {}),
    rescheduleCount: Number(r.reschedule_count ?? 0),
    image: s?.image ?? FALLBACK_IMG,
    alt: s?.alt ?? 'Service photo',
    ...(r.note ? { note: r.note } : {}),
    ...(r.status === 'Pending' ? { expiresIn: '23h 59m' } : {}),
  };
}

async function resolveStoredImage(supabase: ReturnType<typeof createClient>, source: string | null | undefined) {
  if (!source) return FALLBACK_IMG;
  if (source.startsWith('/') || source.startsWith('blob:') || source.startsWith('data:image/')) return source;
  try {
    const url = new URL(source);
    if (url.protocol === 'https:' && (url.hostname.endsWith('.supabase.co') || url.hostname.endsWith('.lovable.app') || url.hostname.endsWith('.lovable.dev'))) {
      return source;
    }
    return FALLBACK_IMG;
  } catch {
    const { data, error } = await supabase.storage.from('service-images').createSignedUrl(source, 604800);
    return error || !data?.signedUrl ? FALLBACK_IMG : data.signedUrl;
  }
}

// ---------- hydration ----------
let hydrating: Promise<void> | null = null;
let channel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;

export async function hydrateStore(): Promise<void> {
  if (hydrating) return hydrating;
  hydrating = loadAll().finally(() => {
    hydrating = null;
  });
  return hydrating;
}

async function loadAll(): Promise<void> {
  const supabase = createClient();
  try {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth?.user?.id ?? null;

    let profileId: string | null = null;
    let role: string | undefined;
    if (uid) {
      const [profileIdResult, roleResult] = await Promise.all([
        supabase.rpc('current_profile_id'),
        supabase.rpc('current_app_role'),
      ]);
      profileId = profileIdResult.data ?? uid;
      role = roleResult.data ?? undefined;
    }

    const [catRes, provRes, svcRes, revRes, availRes] = await Promise.all([
      supabase.from('categories').select('name, sort_order, is_active').order('sort_order', { ascending: true }),
      supabase.from('providers').select('*').order('code', { ascending: true }),
      supabase.from('services').select('*').order('code', { ascending: true }),
      supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      supabase.from('provider_availability').select('*'),
    ]);

    const providerRows = await Promise.all((provRes.data ?? []).map(async (row) => ({
      ...row,
      image_url: await resolveStoredImage(supabase, row.image_url),
    })));
    const serviceRows = await Promise.all((svcRes.data ?? []).map(async (row) => ({
      ...row,
      image_url: await resolveStoredImage(supabase, row.image_url),
    })));

    const providers = providerRows.map(mapProvider);
    const provByUuid = new Map(providers.map((p) => [p.uuid as string, p]));
    const services = serviceRows.map((r) => mapService(r, provByUuid));
    const svcByUuid = new Map(services.map((s) => [s.uuid as string, s]));
    const provByCode = new Map(providers.map((p) => [p.id, p]));

    const reviews: Review[] = (revRes.data ?? []).map((r: any) => {
      const serviceId = svcByUuid.get(r.service_id)?.id;
      const providerId = provByUuid.get(r.provider_id)?.id;
      return {
        id: r.id,
        author: r.author_name,
        authorImage: r.author_image || FALLBACK_IMG,
        authorAlt: `${r.author_name} profile photo`,
        rating: r.rating,
        date: fmtJoined(r.created_at),
        text: r.body,
        helpful: r.helpful,
        ...(serviceId ? { serviceId } : {}),
        ...(providerId ? { providerId } : {}),
      };
    });

    const availability: Record<string, AvailabilityRule[]> = {};
    (availRes.data ?? []).forEach((a: any) => {
      const code = provByUuid.get(a.provider_id)?.id;
      if (!code) return;
      (availability[code] ||= []).push({
        dayOfWeek: a.day_of_week,
        enabled: a.enabled,
        start: a.start_time,
        end: a.end_time,
      });
    });

    const cats = (catRes.data ?? []).filter((c: any) => c.is_active).map((c: any) => c.name as string);

    // Slot reservations: any signed-in or anonymous visitor needs to see taken slots. Use the public RPC-free
    // view through bookings when allowed (own / provider / admin); otherwise fall back to none.
    let bookingRows: any[] = [];
    let reservationRows: any[] = [];
    let users: AdminUser[] = [];
    let audit: AuditEntry[] = [];
    let reports: ReportedItem[] = [];
    let myProvider: MyProviderInfo | null = null;
    let daily: ChartPoint[] = [];
    let catVol: CategoryPoint[] = [];

    if (uid) {
      const bkRes = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
      bookingRows = bkRes.data ?? [];
      reservationRows = bookingRows;

      if (role === 'provider') {
        const mp = providerRows.find((p: any) => p.user_id === profileId);
        if (mp) myProvider = { uuid: mp.id, code: mp.code, bufferMinutes: mp.buffer_minutes ?? 15 };
      }

      if (role === 'admin') {
        const [usersRes, auditRes, repRes, dRes, cRes] = await Promise.all([
          supabase.rpc('admin_list_user_profiles'),
          supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(300),
          supabase.from('reported_content').select('*').order('created_at', { ascending: false }),
          supabase.rpc('analytics_daily_bookings'),
          supabase.rpc('analytics_category_volume'),
        ]);
        const counts = new Map<string, number>();
        bookingRows.forEach((b: any) => {
          if (b.customer_id) counts.set(b.customer_id, (counts.get(b.customer_id) ?? 0) + 1);
          const pr = provByUuid.get(b.provider_id);
          if (pr?.userId) counts.set(pr.userId, (counts.get(pr.userId) ?? 0) + 1);
        });
        users = (usersRes.data ?? []).map((u: any) => {
          const providerRow = providerRows.find((p: any) => p.user_id === u.id);
          const provider = providerRow ? provByUuid.get(providerRow.id) : undefined;
          return {
            id: u.id,
            name: u.full_name,
            email: u.email,
            role: u.role as AdminUser['role'],
            status: u.status,
            joined: fmtJoined(u.created_at),
            bookings: counts.get(u.id) ?? 0,
            avatar: u.avatar_url || provider?.image || FALLBACK_IMG,
            alt: `${u.full_name} profile photo`,
          };
        });
        audit = (auditRes.data ?? []).map((a: any) => ({
          id: a.code || a.id,
          at: fmtShort(a.at),
          actor: a.actor_name,
          actorRole: a.actor_role,
          action: a.action,
          target: a.target,
          category: a.category,
          severity: a.severity,
          ip: a.ip,
        }));
        reports = (repRes.data ?? []).map((r: any) => ({
          id: r.id,
          targetType: r.target_type,
          targetId: r.target_id,
          reason: r.reason,
          status: r.status,
          createdAt: r.created_at,
        }));
        daily = (dRes.data ?? []).map((d: any) => ({ day: d.day, bookings: Number(d.bookings), cancelled: Number(d.cancelled) }));
        catVol = (cRes.data ?? []).map((c: any) => ({ category: c.category, bookings: Number(c.bookings) }));
      }
    }

    const bookings = bookingRows.map((r) => mapBooking(r, svcByUuid, provByUuid));

    let cases: BookingCase[] = [];
    if (uid) {
      const caseRes = await supabase.from('booking_cases').select('*').order('created_at', { ascending: false });
      const bkByUuid = new Map(bookings.map((b) => [b.uuid as string, b]));
      let nameByUser = new Map<string, string>();
      const custIds = Array.from(new Set((caseRes.data ?? []).map((c: any) => c.customer_id).filter(Boolean)));
      if (custIds.length > 0) {
        const pr = await supabase.from('user_profiles').select('id, full_name').in('id', custIds as string[]);
        nameByUser = new Map((pr.data ?? []).map((p: any) => [p.id as string, p.full_name as string]));
      }
      cases = (caseRes.data ?? []).map((c: any) => {
        const bk = bkByUuid.get(c.booking_id);
        return {
          id: c.id,
          bookingUuid: c.booking_id,
          bookingCode: bk?.id ?? '',
          serviceTitle: bk?.serviceTitle ?? 'Service',
          customerName: bk?.customerName || nameByUser.get(c.customer_id) || 'Customer',
          providerName: bk?.providerName ?? provByUuid.get(c.provider_id)?.name ?? 'Provider',
          kind: c.kind,
          status: c.status,
          reasonCategory: c.reason_category,
          reasonDetail: c.reason_detail,
          refundPercent: Number(c.refund_percent ?? 0),
          refundAmount: Number(c.refund_amount ?? 0),
          adminNote: c.admin_note,
          forwardedAt: c.forwarded_at ?? undefined,
          providerOpinion: c.provider_opinion,
          providerRespondedAt: c.provider_responded_at ?? undefined,
          createdAt: c.created_at,
        } as BookingCase;
      });
    }

    // Slot occupancy is public (no personal data) so guests also see taken times.
    let rescheduleRows: RescheduleRequest[] = [];
    if (uid) {
      const rsRes = await supabase.from('booking_reschedules').select('*').order('created_at', { ascending: false });
      const bkMap = new Map(bookings.map((b) => [b.uuid as string, b]));
      rescheduleRows = (rsRes.data ?? []).map((r: any) => {
        const bk = bkMap.get(r.booking_id);
        return {
          id: r.id,
          bookingUuid: r.booking_id,
          bookingCode: bk?.id ?? '',
          serviceTitle: bk?.serviceTitle ?? 'Service',
          customerName: bk?.customerName ?? 'Customer',
          customerEmail: bk?.customerEmail ?? '',
          providerName: bk?.providerName ?? provByUuid.get(r.provider_id)?.name ?? 'Provider',
          price: bk?.price ?? 0,
          durationMin: bk?.durationMin ?? 60,
          oldDateKey: r.old_slot_date,
          oldDate: fmtDateKey(r.old_slot_date),
          oldTime: r.old_slot_time,
          newDateKey: r.new_slot_date,
          newDate: fmtDateKey(r.new_slot_date),
          newTime: r.new_slot_time,
          reason: r.reason ?? '',
          status: r.status,
          providerNote: r.provider_note ?? '',
          createdAt: r.created_at,
        } as RescheduleRequest;
      });
    }

    const today = new Date();
    const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    const to = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 60);
    const key = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const slotRes = await supabase.rpc('get_taken_slots', { p_from: key(from), p_to: key(to) });
    const reservations: Reservation[] = (slotRes.data ?? []).map((r: any) => ({
      providerId: r.provider_code,
      dateKey: r.slot_date,
      time: r.slot_time,
      bookingId: 'slot',
    }));
    void reservationRows;

    void provByCode;
    setState({
      ready: true,
      error: null,
      users,
      bookings,
      audit,
      reservations,
      services,
      providers,
      reviews,
      categories: cats,
      reports,
      availability,
      dailyBookings: daily,
      categoryVolume: catVol,
      myProvider,
      cases,
      reschedules: rescheduleRows,
    });
  } catch (e: any) {
    setState({ ready: true, error: e?.message ?? 'Failed to load data' });
  }
}

export function clearStore() {
  state = { ...EMPTY, ready: true };
  emit();
}

export function startRealtime(profileId: string | null, role: Role | null) {
  if (channel || typeof window === 'undefined' || !profileId || !role) return;
  const providerId = role === 'provider' ? state.myProvider?.uuid : undefined;
  if (role === 'provider' && !providerId) return;
  const supabase = createClient();
  const scheduleRefresh = () => {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      void hydrateStore();
    }, 350);
  };
  const liveChannel = supabase.channel(
    `booknest-reschedules-${role}-${profileId}-${Math.random().toString(36).slice(2)}`
  );
  const addOwnerEvents = (column: 'customer_id' | 'provider_id', ownerId: string) => {
    const filter = `${column}=eq.${ownerId}`;
    liveChannel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'booking_reschedules', filter }, scheduleRefresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'booking_reschedules', filter }, scheduleRefresh);
  };

  if (role === 'admin') {
    liveChannel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'booking_reschedules' }, scheduleRefresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'booking_reschedules' }, scheduleRefresh);
  } else if (role === 'provider' && providerId) {
    addOwnerEvents('provider_id', providerId);
  } else {
    addOwnerEvents('customer_id', profileId);
  }
  channel = liveChannel.subscribe();
}

export function stopRealtime() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  if (!channel) return;
  createClient().removeChannel(channel);
  channel = null;
}

// ---------- queries over the snapshot ----------
export function getProvider(id: string): Provider | undefined {
  return state.providers.find((p) => p.id === id || p.uuid === id);
}

export function getProvidersForCategory(category: string): Provider[] {
  return state.providers.filter((p) => p.categories.includes(category));
}

export function isSlotTaken(providerId: string, dateKey: string, time: string): boolean {
  return state.reservations.some((r) => r.providerId === providerId && r.dateKey === dateKey && r.time === time);
}

// ---------- mutations ----------
export interface CreateBookingInput {
  serviceId: string; // service code (svc-001) or uuid
  providerId: string; // provider code or uuid
  dateKey: string;
  time: string;
  note?: string;
  promoCode?: string;
}

export interface CreateBookingResult {
  ok: boolean;
  reason?: string;
  code?: string;
  id?: string;
}

export async function createBooking(input: CreateBookingInput): Promise<CreateBookingResult> {
  const supabase = createClient();
  const svc = state.services.find((s) => s.id === input.serviceId || s.uuid === input.serviceId);
  const prov = state.providers.find((p) => p.id === input.providerId || p.uuid === input.providerId);
  if (!svc?.uuid) return { ok: false, reason: 'service_not_found' };
  const providerId = prov?.uuid ?? svc.providerUuid;
  const promoCode = input.promoCode?.trim();
  const { data, error } = await supabase.rpc('create_booking', {
    p_service_id: svc.uuid,
    p_slot_date: input.dateKey,
    p_slot_time: input.time,
    p_note: input.note ?? '',
    ...(providerId ? { p_provider_id: providerId } : {}),
    ...(promoCode ? { p_promo_code: promoCode } : {}),
  });
  if (error) return { ok: false, reason: error.message };
  const res = data as { ok: boolean; reason?: string; code?: string; id?: string };
  await hydrateStore();
  return res;
}

async function runRpc<Name extends keyof Database['public']['Functions']>(
  fn: Name,
  args: Database['public']['Functions'][Name]['Args'],
): Promise<{ ok: boolean; reason?: string }> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, reason: error.message };
  await hydrateStore();
  if (!data || typeof data !== 'object' || !('ok' in data)) {
    return { ok: false, reason: 'The requested action did not return a result.' };
  }
  const result = data as { ok?: unknown; reason?: unknown };
  return {
    ok: result.ok === true,
    ...(typeof result.reason === 'string' ? { reason: result.reason } : {}),
  };
}

export async function setBookingStatusInStore(id: string, status: BookingStatus, _actor?: string, reason = '') {
  const b = state.bookings.find((x) => x.id === id || x.uuid === id);
  if (!b?.uuid) return { ok: false, reason: 'not_found' };
  void _actor;
  return runRpc('set_booking_status', { p_booking_id: b.uuid, p_status: status, p_reason: reason });
}

export async function cancelBookingInStore(id: string, _actor?: string, reason = '') {
  void _actor;
  return setBookingStatusInStore(id, 'Cancelled', undefined, reason);
}

export async function previewCancellation(bookingUuid: string): Promise<{ ok: boolean; percent: number; paid: number; amount: number }> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('preview_cancellation', { p_booking_id: bookingUuid });
  const res = data as { ok?: boolean; percent?: number; paid?: number; amount?: number } | null;
  if (error || !res?.ok) return { ok: false, percent: 0, paid: 0, amount: 0 };
  return { ok: true, percent: Number(res.percent ?? 0), paid: Number(res.paid ?? 0), amount: Number(res.amount ?? 0) };
}

// Customer asks for a refund on a Completed booking (needs admin approval).
export async function requestRefundInStore(bookingUuid: string, reasonCategory: string, reasonDetail: string) {
  return runRpc('request_booking_refund', {
    p_booking_id: bookingUuid,
    p_reason_category: reasonCategory,
    p_reason_detail: reasonDetail,
  });
}

export async function forwardCaseToProvider(caseId: string, adminNote: string) {
  return runRpc('forward_case_to_provider', { p_case_id: caseId, p_admin_note: adminNote });
}

export async function providerRespondToCase(caseId: string, opinion: string) {
  return runRpc('provider_respond_to_case', { p_case_id: caseId, p_opinion: opinion });
}

// Customer asks to move a booking to another slot (same service + provider). Provider must approve.
export async function requestRescheduleInStore(bookingUuid: string, newDateKey: string, newTime: string, reason = '') {
  return runRpc('request_reschedule', {
    p_booking_id: bookingUuid,
    p_new_date: newDateKey,
    p_new_time: newTime,
    p_reason: reason,
  });
}

export async function withdrawRescheduleInStore(requestId: string) {
  return runRpc('withdraw_reschedule', { p_request_id: requestId });
}

export async function respondToRescheduleInStore(requestId: string, approve: boolean, note = '') {
  return runRpc('respond_to_reschedule', { p_request_id: requestId, p_approve: approve, p_note: note });
}

export async function submitReviewInStore(bookingId: string, rating: number, body: string) {
  const b = state.bookings.find((x) => x.id === bookingId || x.uuid === bookingId);
  if (!b?.uuid) return { ok: false, reason: 'not_found' };
  return runRpc('submit_review', { p_booking_id: b.uuid, p_rating: rating, p_body: body });
}

// Kept for API compatibility: reviews are now persisted through submitReviewInStore.
export function markReviewedInStore(id: string) {
  state = { ...state, bookings: state.bookings.map((b) => (b.id === id ? { ...b, reviewed: true } : b)) };
  emit();
}

export async function setUserStatusInStore(id: string, status: AdminUser['status'], isApproval = false) {
  return runRpc('set_user_status', { p_user_id: id, p_status: status, p_is_approval: isApproval });
}

export async function moderateServiceInStore(serviceId: string, next: 'Live' | 'Hidden' | 'Flagged') {
  const s = state.services.find((x) => x.id === serviceId || x.uuid === serviceId);
  if (!s?.uuid) return { ok: false, reason: 'not_found' };
  return runRpc('moderate_service', { p_service_id: s.uuid, p_state: next });
}

export async function reportContentInStore(targetType: 'service' | 'review' | 'user', targetId: string, reason: string) {
  return runRpc('report_content', { p_target_type: targetType, p_target_id: targetId, p_reason: reason });
}

export async function dismissReportInStore(reportId: string, status: 'Resolved' | 'Dismissed') {
  const supabase = createClient();
  const { error } = await supabase.from('reported_content').update({ status }).eq('id', reportId);
  if (error) return { ok: false, reason: error.message };
  await hydrateStore();
  return { ok: true };
}

export interface ServiceInput {
  title: string;
  category: string;
  price: number;
  durationMin: number;
  description: string;
  imageUrl?: string;
}

export async function uploadServiceImage(file: File): Promise<{ ok: true; url: string } | { ok: false; reason: string }> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) return { ok: false, reason: 'Use a JPG, PNG, WEBP or GIF image' };
  if (file.size > 5 * 1024 * 1024) return { ok: false, reason: 'Image must be smaller than 5 MB' };
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth?.user?.id;
  if (!uid) return { ok: false, reason: 'Please sign in again to upload images' };
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`;
  const { error } = await supabase.storage.from('service-images').upload(path, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  });
  if (error) return { ok: false, reason: error.message };
  return { ok: true, url: path };
}

export async function saveServiceInStore(input: ServiceInput, existingId?: string) {
  const supabase = createClient();
  const mp = state.myProvider;
  if (!mp) return { ok: false, reason: 'No provider profile' };
  if (existingId) {
    const s = state.services.find((x) => x.id === existingId || x.uuid === existingId);
    if (!s?.uuid) return { ok: false, reason: 'not_found' };
    const patch: Database['public']['Tables']['services']['Update'] = {
      title: input.title,
      category: input.category,
      price: input.price,
      duration_min: input.durationMin,
      description: input.description,
    };
    if (input.imageUrl) {
      patch.image_url = input.imageUrl;
      patch.image_alt = input.title;
    }
    const { error } = await supabase.from('services').update(patch).eq('id', s.uuid);
    if (error) return { ok: false, reason: error.message };
  } else {
    const prov = state.providers.find((p) => p.uuid === mp.uuid);
    const { error } = await supabase.from('services').insert({
      code: `svc-${Math.random().toString(36).slice(2, 8)}`,
      provider_id: mp.uuid,
      title: input.title,
      category: input.category,
      price: input.price,
      duration_min: input.durationMin,
      description: input.description,
      image_url: input.imageUrl || FALLBACK_IMG,
      image_alt: input.imageUrl ? input.title : 'Service photo',
      location: prov?.location ?? '',
      next_available: 'See calendar',
    });
    if (error) return { ok: false, reason: error.message };
  }
  await hydrateStore();
  return { ok: true };
}

export async function bulkImportServicesInStore(inputs: ServiceInput[]) {
  const supabase = createClient();
  const mp = state.myProvider;
  if (!mp) return { ok: false, reason: 'No provider profile', inserted: 0, updated: 0 };
  if (inputs.length === 0) return { ok: true, inserted: 0, updated: 0 };
  const prov = state.providers.find((p) => p.uuid === mp.uuid);
  const normTitle = (t: string) => t.trim().replace(/\s+/g, ' ').toLowerCase();

  // De-duplicate titles within the uploaded file (last occurrence wins)
  const byTitle = new Map<string, ServiceInput>();
  inputs.forEach((input) => byTitle.set(normTitle(input.title), input));

  const { data: existing, error: existingError } = await supabase
    .from('services')
    .select('id, title')
    .eq('provider_id', mp.uuid);
  if (existingError) return { ok: false, reason: existingError.message, inserted: 0, updated: 0 };

  const existingByTitle = new Map<string, string>();
  (existing ?? []).forEach((s: any) => {
    const key = normTitle(String(s.title ?? ''));
    if (!existingByTitle.has(key)) existingByTitle.set(key, s.id);
  });

  const toInsert: any[] = [];
  const toUpdate: { id: string; input: ServiceInput }[] = [];
  byTitle.forEach((input, key) => {
    const existingId = existingByTitle.get(key);
    if (existingId) {
      toUpdate.push({ id: existingId, input });
    } else {
      toInsert.push({
        code: `svc-${Math.random().toString(36).slice(2, 8)}${Math.random().toString(36).slice(2, 4)}`,
        provider_id: mp.uuid,
        title: input.title,
        category: input.category,
        price: input.price,
        duration_min: input.durationMin,
        description: input.description,
        image_url: FALLBACK_IMG,
        image_alt: 'Service photo',
        location: prov?.location ?? '',
        next_available: 'See calendar',
      });
    }
  });

  for (const u of toUpdate) {
    const { error } = await supabase
      .from('services')
      .update({
        title: u.input.title,
        category: u.input.category,
        price: u.input.price,
        duration_min: u.input.durationMin,
        description: u.input.description,
      })
      .eq('id', u.id);
    if (error) {
      await hydrateStore();
      return { ok: false, reason: error.message, inserted: 0, updated: 0 };
    }
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from('services').insert(toInsert);
    if (error) {
      await hydrateStore();
      return { ok: false, reason: error.message, inserted: 0, updated: toUpdate.length };
    }
  }

  await hydrateStore();
  return { ok: true, inserted: toInsert.length, updated: toUpdate.length };
}

export async function setServiceActiveInStore(serviceId: string, active: boolean) {
  const supabase = createClient();
  const s = state.services.find((x) => x.id === serviceId || x.uuid === serviceId);
  if (!s?.uuid) return { ok: false, reason: 'not_found' };
  const { error } = await supabase.from('services').update({ is_active: active }).eq('id', s.uuid);
  if (error) return { ok: false, reason: error.message };
  await hydrateStore();
  return { ok: true };
}

export async function deleteServiceInStore(serviceId: string) {
  const supabase = createClient();
  const s = state.services.find((x) => x.id === serviceId || x.uuid === serviceId);
  if (!s?.uuid) return { ok: false, reason: 'not_found' };
  const { error } = await supabase.from('services').delete().eq('id', s.uuid);
  if (error) return { ok: false, reason: error.message };
  await hydrateStore();
  return { ok: true };
}

export async function saveAvailabilityInStore(rules: AvailabilityRule[], bufferMinutes: number) {
  const supabase = createClient();
  const mp = state.myProvider;
  if (!mp) return { ok: false, reason: 'No provider profile' };
  const rows = rules.map((r) => ({
    provider_id: mp.uuid,
    day_of_week: r.dayOfWeek,
    enabled: r.enabled,
    start_time: r.start,
    end_time: r.end,
  }));
  const { error } = await supabase.from('provider_availability').upsert(rows, { onConflict: 'provider_id,day_of_week' });
  if (error) return { ok: false, reason: error.message };
  const workDays = rules.filter((r) => r.enabled).map((r) => r.dayOfWeek);
  const { error: pErr } = await supabase
    .from('providers')
    .update({ work_days: workDays, buffer_minutes: bufferMinutes })
    .eq('id', mp.uuid);
  if (pErr) return { ok: false, reason: pErr.message };
  await hydrateStore();
  return { ok: true };
}

export async function saveCategoryInStore(name: string) {
  const supabase = createClient();
  const { error } = await supabase.from('categories').insert({ name, sort_order: state.categories.length + 1 });
  if (error) return { ok: false, reason: error.message };
  await hydrateStore();
  return { ok: true };
}

export async function logAudit(_entry: Omit<AuditEntry, 'id' | 'at' | 'ip'>) {
  // Audit entries are written server-side by the RPCs that perform each action.
  void _entry;
}
