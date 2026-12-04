"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { votePacks } from "@/lib/payments/packs";

function refreshVotePages() {
  revalidatePath("/admin/transactions");
  revalidatePath("/");
  revalidatePath("/candidates");
  revalidatePath("/candidates/[slug]", "page");
  revalidatePath("/classement");
}

export async function approveManualOrderAction(formData: FormData) {
  await requireRole("admin");

  const reference = String(formData.get("reference") ?? "").trim();
  const amountReceived = Number(formData.get("amountReceived"));
  if (!reference || !Number.isInteger(amountReceived) || amountReceived <= 0) {
    redirect("/admin/transactions?error=amount");
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("vote_orders")
    .select("reference, amount, votes, provider, status, provider_ref")
    .eq("reference", reference)
    .maybeSingle();

  if (!order || order.provider !== "manual" || order.status !== "pending") {
    redirect("/admin/transactions?error=order");
  }

  const receivedPack = votePacks.find((pack) => pack.amount === amountReceived);
  if (!receivedPack) {
    redirect("/admin/transactions?error=amount");
  }

  const adjusted =
    Number(order.amount) !== receivedPack.amount || Number(order.votes) !== receivedPack.votes;

  if (adjusted) {
    const { error: updateError } = await admin
      .from("vote_orders")
      .update({ amount: receivedPack.amount, votes: receivedPack.votes })
      .eq("reference", order.reference)
      .eq("status", "pending");

    if (updateError) {
      redirect("/admin/transactions?error=order");
    }
  }

  const { data: result, error } = await admin.rpc("credit_vote_order", {
    p_reference: order.reference,
    p_provider_ref: order.provider_ref ?? order.reference,
    p_amount: receivedPack.amount,
  });

  if (error || (result !== "ok" && result !== "already_paid")) {
    redirect("/admin/transactions?error=credit");
  }

  refreshVotePages();
  redirect(adjusted ? "/admin/transactions?credited=adjusted" : "/admin/transactions?credited=1");
}

export async function rejectManualOrderAction(formData: FormData) {
  await requireRole("admin");

  const reference = String(formData.get("reference") ?? "").trim();
  if (!reference) redirect("/admin/transactions?error=order");

  const admin = createAdminClient();
  const { error } = await admin
    .from("vote_orders")
    .update({ status: "failed" })
    .eq("reference", reference)
    .eq("provider", "manual")
    .eq("status", "pending");

  if (error) redirect("/admin/transactions?error=order");

  refreshVotePages();
  redirect("/admin/transactions?rejected=1");
}
