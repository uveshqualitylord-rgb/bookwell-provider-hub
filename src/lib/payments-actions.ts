'use client';

import { useCallback, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  cancelBookingAndRefund,
  confirmBookingPayment,
  createCheckoutSession,
  processApprovedRefund,
} from "@/lib/payments.functions";
import { hydrateStore } from "@/lib/mockStore";

export function useBookNestPayments() {
  const createCheckout = useServerFn(createCheckoutSession);
  const confirmPayment = useServerFn(confirmBookingPayment);
  const cancelAndRefund = useServerFn(cancelBookingAndRefund);
  const issueApprovedRefund = useServerFn(processApprovedRefund);

  const startCheckout = useCallback(
    (bookingId: string) => createCheckout({ data: { bookingId } }),
    [createCheckout],
  );

  const confirm = useCallback(async (sessionId: string) => {
      const result = await confirmPayment({ data: { sessionId } });
      await hydrateStore();
      return result;
    }, [confirmPayment]);

  const cancel = useCallback(async (bookingId: string, reasonCategory: string, reasonDetail: string) => {
      const result = await cancelAndRefund({ data: { bookingId, reasonCategory, reasonDetail } });
      await hydrateStore();
      return result;
    }, [cancelAndRefund]);

  const decideRefund = useCallback(async (caseId: string, approve: boolean, adminNote: string) => {
      const { data, error } = await supabase.rpc("decide_refund_case", {
        p_case_id: caseId,
        p_approve: approve,
        p_admin_note: adminNote,
      });
      if (error) return { ok: false, reason: error.message };

      const decision = data as { ok?: boolean; reason?: string } | null;
      await hydrateStore();
      if (decision?.ok !== true) {
        return { ok: false, reason: decision?.reason ?? "Could not save your decision." };
      }
      if (!approve) return { ok: true };

      const result = await issueApprovedRefund({ data: { caseId } });
      await hydrateStore();
      return result;
    }, [issueApprovedRefund]);

  return useMemo(() => ({ startCheckout, confirm, cancel, decideRefund }), [startCheckout, confirm, cancel, decideRefund]);
}