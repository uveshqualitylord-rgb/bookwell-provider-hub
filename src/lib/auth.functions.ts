import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const linkCurrentLegacyUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.auth.getUser();
    const user = data.user;

    if (error || !user || user.id !== context.userId || !user.email || !user.email_confirmed_at) {
      return { ok: false, linked: false, reason: "verified_email_required" };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error: linkError } = await supabaseAdmin.rpc("link_legacy_user", {
      p_auth_user_id: user.id,
      p_email: user.email,
    });

    if (linkError) return { ok: false, linked: false, reason: "account_link_failed" };
    const response = result as { ok?: boolean; linked?: boolean; reason?: string } | null;
    return {
      ok: response?.ok === true,
      linked: response?.linked === true,
      ...(response?.reason ? { reason: response.reason } : {}),
    };
  });