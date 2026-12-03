import "server-only";
import { env, isCinetPayConfigured } from "@/lib/env";

const BASE_URL = "https://api-checkout.cinetpay.com/v2";

export { isCinetPayConfigured };

export async function initCinetPayPayment(params: {
  reference: string;
  amount: number;
  currency: string;
  description: string;
  email: string;
  notifyUrl: string;
  returnUrl: string;
}): Promise<{ paymentUrl: string } | { error: string }> {
  const response = await fetch(`${BASE_URL}/payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      apikey: env.cinetpayApiKey,
      site_id: env.cinetpaySiteId,
      transaction_id: params.reference,
      amount: params.amount,
      currency: params.currency,
      description: params.description,
      notify_url: params.notifyUrl,
      return_url: params.returnUrl,
      channels: "ALL",
      lang: "fr",
      customer_email: params.email,
    }),
  });

  let payload: {
    code?: string;
    message?: string;
    data?: { payment_url?: string };
  } = {};
  try {
    payload = await response.json();
  } catch {
    return { error: "Réponse de paiement illisible." };
  }

  if (!response.ok || !payload.data?.payment_url) {
    return { error: payload.message ?? "Le paiement n'a pas pu être initialisé." };
  }

  return { paymentUrl: payload.data.payment_url };
}

export async function checkCinetPayPayment(reference: string): Promise<
  | { ok: true; status: string; amount: number; currency: string }
  | { ok: false; status: string | null }
> {
  const response = await fetch(`${BASE_URL}/payment/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      apikey: env.cinetpayApiKey,
      site_id: env.cinetpaySiteId,
      transaction_id: reference,
    }),
  });

  if (!response.ok) return { ok: false, status: null };

  const payload = (await response.json().catch(() => null)) as
    | {
        data?: { status?: string; amount?: number | string; currency?: string };
      }
    | null;

  const status = payload?.data?.status ?? null;
  if (!status) return { ok: false, status: null };

  return {
    ok: true,
    status,
    amount: Number(payload?.data?.amount ?? 0),
    currency: String(payload?.data?.currency ?? ""),
  };
}
