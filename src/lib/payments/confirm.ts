import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkCinetPayPayment } from "@/lib/payments/cinetpay";

export type ConfirmationResult =
  | "paid"
  | "already_paid"
  | "pending"
  | "failed"
  | "not_found"
  | "mismatch";

// Vérifie l'état réel auprès de CinetPay puis crédite les votes (idempotent).
export async function confirmVoteOrder(
  reference: string,
  providerRef?: string,
): Promise<ConfirmationResult> {
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("vote_orders")
    .select("reference, amount, currency, status")
    .eq("reference", reference)
    .maybeSingle();

  if (!order) return "not_found";
  if (order.status === "paid") return "already_paid";
  if (order.status === "failed") return "failed";

  const check = await checkCinetPayPayment(reference);
  if (!check.ok) return "pending";

  if (
    check.status === "REFUSED" ||
    check.status === "CANCELLED" ||
    check.status === "CANCELED"
  ) {
    await admin.from("vote_orders").update({ status: "failed" }).eq("reference", reference);
    return "failed";
  }

  if (check.status !== "ACCEPTED") return "pending";

  if (check.amount !== order.amount || check.currency !== order.currency) {
    await admin.from("vote_orders").update({ status: "failed" }).eq("reference", reference);
    return "mismatch";
  }

  const { data: result, error } = await admin.rpc("credit_vote_order", {
    p_reference: reference,
    p_provider_ref: providerRef ?? reference,
    p_amount: order.amount,
  });

  if (error) return "pending";
  return result === "ok" || result === "already_paid" ? "paid" : "pending";
}
