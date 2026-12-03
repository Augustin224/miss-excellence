import { NextResponse } from "next/server";
import { env, isCinetPayConfigured, isSupabaseConfigured } from "@/lib/env";
import { confirmVoteOrder } from "@/lib/payments/confirm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readPayload(request: Request) {
  const raw = await request.text();
  try {
    const json = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(json).map(([key, value]) => [key, String(value)]));
  } catch {
    return Object.fromEntries(new URLSearchParams(raw));
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured || !env.serviceRoleKey || !isCinetPayConfigured) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  let payload: Record<string, string>;
  try {
    payload = await readPayload(request);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const reference = payload.cpm_trans_id ?? payload.transaction_id ?? "";
  if (!reference) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    // L'état réel est revérifié auprès de CinetPay : le corps reçu ne fait foi.
    const result = await confirmVoteOrder(reference, payload.cpm_trans_id);
    const ok = result === "paid" || result === "already_paid";

    if (result === "pending") {
      return NextResponse.json({ ok: false, pending: true }, { status: 502 });
    }

    return NextResponse.json({ ok });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
