import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type StripeRecord = Record<string, unknown>;

function record(value: unknown): StripeRecord {
  return value !== null && typeof value === "object" ? (value as StripeRecord) : {};
}

async function stripeRequest(secret: string, path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${secret}`);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/x-www-form-urlencoded");
  }

  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    ...init,
    headers,
  });
  const body = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, data: record(body) };
}

function checkoutTotal(price: number, fee: number, discount: number) {
  return Math.max(0, Number(price) + Number(fee) - Number(discount));
}

function paymentIntentId(value: unknown) {
  if (typeof value === "string") return value;
  const intent = record(value);
  return typeof intent["id"] === "string" ? intent["id"] : null;
}

function customerId(value: unknown) {
  if (typeof value === "string") return value;
  const customer = record(value);
  return typeof customer["id"] === "string" ? customer["id"] : null;
}

export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { bookingId: string }) => {
    if (!input || typeof input.bookingId !== "string" || input.bookingId.length < 8) {
      throw new Error("Invalid booking.");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: profileId } = await context.supabase.rpc("current_profile_id");
    if (!profileId) return { ok: false, reason: "Your account is not ready yet." };

    const { data: booking, error } = await context.supabase
      .from("bookings")
      .select("id,code,customer_id,service_id,customer_email,price,booking_fee,discount_amount,payment,status,stripe_session_id")
      .eq("id", data.bookingId)
      .maybeSingle();
    if (error || !booking || booking.customer_id !== profileId) {
      return { ok: false, reason: "Booking not found." };
    }
    if (booking.status !== "Pending" && booking.status !== "Confirmed") {
      return { ok: false, reason: "This booking is no longer available for payment." };
    }
    if (booking.payment === "Paid") return { ok: false, reason: "This booking is already paid." };

    const total = checkoutTotal(booking.price, booking.booking_fee, booking.discount_amount);
    const amountCents = Math.round(total * 100);
    if (!Number.isFinite(amountCents) || amountCents < 1) {
      return { ok: false, reason: "The booking total is invalid." };
    }

    const { data: service } = await context.supabase
      .from("services")
      .select("title")
      .eq("id", booking.service_id)
      .maybeSingle();
    const secret = process.env["STRIPE_SECRET_KEY"];
    if (!secret) return { ok: false, reason: "Online payments are not configured yet." };

    let idempotencyKey = `booknest-checkout-${booking.id}-initial`;
    if (booking.stripe_session_id) {
      const existing = await stripeRequest(secret, `checkout/sessions/${encodeURIComponent(booking.stripe_session_id)}`);
      if (!existing.ok) {
        return { ok: false, reason: "Could not check the existing checkout. Please try again." };
      }
      if (existing.data["status"] === "open" && typeof existing.data["url"] === "string") {
        return { ok: true, url: existing.data["url"] };
      }
      if (existing.data["status"] === "complete") {
        return { ok: false, reason: "This checkout is already complete. Refresh the booking before paying again." };
      }
      idempotencyKey = `booknest-checkout-${booking.id}-${booking.stripe_session_id}`;
    }

    const request = getRequest();
    if (!request) return { ok: false, reason: "Could not start secure checkout." };
    const origin = new URL(request.url).origin;
    const bookingPath = `/bookings/${encodeURIComponent(booking.code)}`;
    const form = new URLSearchParams({
      mode: "payment",
      success_url: `${origin}${bookingPath}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${bookingPath}?payment=cancelled`,
      client_reference_id: booking.id,
      customer_email: booking.customer_email,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(amountCents),
      "line_items[0][price_data][product_data][name]": service?.title || "BookNest appointment",
      "metadata[booking_id]": booking.id,
      "metadata[booking_code]": booking.code,
      "payment_intent_data[metadata][booking_id]": booking.id,
      "payment_intent_data[metadata][booking_code]": booking.code,
    });

    const stripe = await stripeRequest(secret, "checkout/sessions", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: form,
    });
    const sessionId = stripe.data["id"];
    const url = stripe.data["url"];
    if (!stripe.ok || typeof sessionId !== "string" || typeof url !== "string") {
      console.error("BookNest checkout session could not be created", stripe.status);
      return { ok: false, reason: "Secure checkout could not be opened. Please try again." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await supabaseAdmin
      .from("bookings")
      .update({ stripe_session_id: sessionId })
      .eq("id", booking.id);
    if (saveError) return { ok: false, reason: "Checkout was created, but the booking could not be updated." };

    return { ok: true, url };
  });

export const confirmBookingPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { sessionId: string }) => {
    if (!input || typeof input.sessionId !== "string" || !input.sessionId.startsWith("cs_")) {
      throw new Error("Invalid checkout session.");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: profileId } = await context.supabase.rpc("current_profile_id");
    if (!profileId) return { ok: false, reason: "Your account is not ready yet." };

    const { data: booking, error } = await context.supabase
      .from("bookings")
      .select("id,customer_id,price,booking_fee,discount_amount,payment,stripe_session_id")
      .eq("stripe_session_id", data.sessionId)
      .maybeSingle();
    if (error || !booking || booking.customer_id !== profileId) {
      return { ok: false, reason: "Payment session not found.", status: "failed" as const };
    }
    if (booking.payment === "Paid") return { ok: true, status: "paid" as const };

    const secret = process.env["STRIPE_SECRET_KEY"];
    if (!secret) return { ok: false, reason: "Online payments are not configured yet.", status: "failed" as const };
    const stripe = await stripeRequest(secret, `checkout/sessions/${encodeURIComponent(data.sessionId)}`);
    if (!stripe.ok) {
      console.error("BookNest payment confirmation could not be fetched", stripe.status);
      return { ok: false, reason: "Could not verify this payment yet.", status: "pending" as const };
    }

    const session = stripe.data;
    const metadata = record(session["metadata"]);
    if (metadata["booking_id"] !== booking.id) {
      return { ok: false, reason: "This payment does not match the booking.", status: "failed" as const };
    }
    if (session["payment_status"] !== "paid" || session["status"] !== "complete") {
      if (session["status"] === "expired") {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.rpc("mark_booking_payment_failed", {
          p_booking_id: booking.id,
          p_session_id: data.sessionId,
        });
        return { ok: false, reason: "Checkout expired before payment was completed.", status: "failed" as const };
      }
      return { ok: true, status: "pending" as const };
    }

    const paidCents = typeof session["amount_total"] === "number" ? session["amount_total"] : 0;
    const expectedCents = Math.round(checkoutTotal(booking.price, booking.booking_fee, booking.discount_amount) * 100);
    if (paidCents !== expectedCents || session["currency"] !== "usd") {
      return { ok: false, reason: "The payment amount did not match the booking.", status: "failed" as const };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: saved, error: saveError } = await supabaseAdmin.rpc("mark_booking_paid", {
      p_booking_id: booking.id,
      p_session_id: data.sessionId,
      p_payment_intent_id: paymentIntentId(session["payment_intent"]) || "",
      p_customer_id: customerId(session["customer"]) || "",
      p_amount: paidCents / 100,
    });
    if (saveError || !record(saved)["ok"]) {
      return { ok: false, reason: "Payment was received, but the booking update needs attention.", status: "pending" as const };
    }
    return { ok: true, status: "paid" as const };
  });

export const cancelBookingAndRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { bookingId: string; reasonCategory: string; reasonDetail: string }) => {
    if (!input || typeof input.bookingId !== "string" || !input.reasonCategory.trim()) {
      throw new Error("A cancellation reason is required.");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: cancelled, error } = await context.supabase.rpc("cancel_booking_with_refund", {
      p_booking_id: data.bookingId,
      p_reason_category: data.reasonCategory,
      p_reason_detail: data.reasonDetail,
    });
    if (error) return { ok: false, reason: "Could not cancel this booking." };
    const result = record(cancelled);
    if (result["ok"] !== true) {
      return { ok: false, reason: typeof result["reason"] === "string" ? result["reason"] : "Could not cancel this booking." };
    }

    const percent = typeof result["percent"] === "number" ? result["percent"] : 0;
    const amount = typeof result["amount"] === "number" ? result["amount"] : 0;
    if (result["needs_refund"] !== true || amount <= 0) {
      return { ok: true, percent, refunded: 0 };
    }

    const { data: booking } = await context.supabase
      .from("bookings")
      .select("id,stripe_payment_intent_id")
      .eq("id", data.bookingId)
      .maybeSingle();
    const secret = process.env["STRIPE_SECRET_KEY"];
    if (!secret || !booking?.stripe_payment_intent_id) {
      return { ok: false, reason: "Your cancellation was saved, but the refund is waiting for payment setup." };
    }

    const form = new URLSearchParams({
      payment_intent: booking.stripe_payment_intent_id,
      amount: String(Math.round(amount * 100)),
    });
    const stripe = await stripeRequest(secret, "refunds", {
      method: "POST",
      headers: { "Idempotency-Key": `booknest-cancel-refund-${booking.id}-${Math.round(amount * 100)}` },
      body: form,
    });
    if (!stripe.ok || typeof stripe.data["id"] !== "string" || stripe.data["status"] !== "succeeded") {
      console.error("BookNest cancellation refund could not be issued", stripe.status);
      return { ok: false, reason: "Your cancellation was saved, but the refund could not be completed yet." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await supabaseAdmin.rpc("mark_booking_refunded", {
      p_booking_id: booking.id,
      p_refund_id: stripe.data["id"],
      p_amount: amount,
    });
    if (saveError) return { ok: false, reason: "Your cancellation was saved, but the refund status could not be updated." };
    return { ok: true, percent, refunded: amount };
  });

export const processApprovedRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { caseId: string }) => {
    if (!input || typeof input.caseId !== "string") throw new Error("Invalid refund request.");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (!isAdmin) return { ok: false, reason: "Only an administrator can issue this refund." };

    const { data: caseRow } = await context.supabase
      .from("booking_cases")
      .select("booking_id,kind,status")
      .eq("id", data.caseId)
      .maybeSingle();
    if (!caseRow || caseRow.kind !== "refund_request" || caseRow.status !== "Approved") {
      return { ok: false, reason: "This refund request has not been approved." };
    }

    const { data: booking } = await context.supabase
      .from("bookings")
      .select("id,amount_paid,stripe_payment_intent_id")
      .eq("id", caseRow.booking_id)
      .maybeSingle();
    if (!booking || !booking.stripe_payment_intent_id || !booking.amount_paid) {
      return { ok: false, reason: "The original payment could not be found." };
    }

    const secret = process.env["STRIPE_SECRET_KEY"];
    if (!secret) return { ok: false, reason: "The refund was approved, but online payments are not configured yet." };
    const amount = Number(booking.amount_paid);
    const form = new URLSearchParams({
      payment_intent: booking.stripe_payment_intent_id,
      amount: String(Math.round(amount * 100)),
    });
    const stripe = await stripeRequest(secret, "refunds", {
      method: "POST",
      headers: { "Idempotency-Key": `booknest-approved-refund-${booking.id}-${Math.round(amount * 100)}` },
      body: form,
    });
    if (!stripe.ok || typeof stripe.data["id"] !== "string" || stripe.data["status"] !== "succeeded") {
      console.error("BookNest approved refund could not be issued", stripe.status);
      return { ok: false, reason: "The refund was approved, but Stripe could not complete it yet." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("mark_booking_refunded", {
      p_booking_id: booking.id,
      p_refund_id: stripe.data["id"],
      p_amount: amount,
    });
    if (error) return { ok: false, reason: "The refund was issued, but the booking status could not be updated." };
    return { ok: true, refunded: amount };
  });