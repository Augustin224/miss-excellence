import type { Metadata } from "next";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isCinetPayConfigured } from "@/lib/env";
import { confirmVoteOrder } from "@/lib/payments/confirm";
import { formatGnf } from "@/lib/payments/packs";
import { HeartIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Retour de paiement" };
export const dynamic = "force-dynamic";

type OrderResult = {
  reference: string;
  votes: number;
  amount: number;
  status: "pending" | "paid" | "failed";
  candidate_id: string;
};

export default async function PaymentReturnPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const raw = query.reference;
  const reference = (Array.isArray(raw) ? raw[0] : raw) ?? "";

  let order: OrderResult | null = null;
  let candidate: { slug: string; display_name: string } | null = null;

  if (reference && env.serviceRoleKey) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("vote_orders")
      .select("reference, votes, amount, status, candidate_id")
      .eq("reference", reference)
      .maybeSingle();
    order = (data as OrderResult | null) ?? null;

    if (order) {
      const { data: row } = await admin
        .from("candidates")
        .select("slug, display_name")
        .eq("id", order.candidate_id)
        .maybeSingle();
      candidate = row ?? null;

      // Si la notification n'est pas encore arrivée (ou en local), on vérifie
      // directement auprès de CinetPay ; le crédit reste idempotent.
      if (order.status === "pending" && isCinetPayConfigured) {
        const result = await confirmVoteOrder(reference);
        if (result === "paid" || result === "already_paid") order.status = "paid";
        else if (result === "failed" || result === "mismatch") order.status = "failed";
      }
    }
  }

  const paid = order?.status === "paid";
  const failed = order?.status === "failed";

  return (
    <div className="container-page max-w-2xl py-14 lg:py-20">
      <div className="card p-8 text-center">
        <span
          className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${
            paid ? "bg-success/10 text-success" : "bg-cream text-gold"
          }`}
        >
          <HeartIcon className="h-6 w-6" />
        </span>

        {paid && order ? (
          <>
            <h1 className="mt-5 font-serif text-3xl">Merci pour votre soutien</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Votre paiement de {formatGnf(Number(order.amount))} est confirmé.{" "}
              <span className="font-medium text-ink">
                {order.votes} vote{order.votes > 1 ? "s" : ""}
              </span>{" "}
              {order.votes > 1 ? "ont été ajoutés" : "a été ajouté"}
              {candidate ? ` au compteur de ${candidate.display_name}.` : " au compteur."}
            </p>
          </>
        ) : failed ? (
          <>
            <h1 className="mt-5 font-serif text-3xl">Paiement non abouti</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              La transaction n&apos;a pas été acceptée. Aucun vote n&apos;a été crédité et aucun
              montant ne sera prélevé. Vous pouvez retenter l&apos;achat depuis le profil de la
              candidate.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-5 font-serif text-3xl">Paiement en cours de confirmation</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Si vous venez de payer, la confirmation de l&apos;opérateur peut prendre quelques
              minutes. Vos votes seront ajoutés automatiquement dès réception. Actualisez cette
              page pour vérifier.
            </p>
            <Link
              href={reference ? `/paiement/retour?reference=${encodeURIComponent(reference)}` : "/"}
              className="btn btn-outline btn-sm mt-5"
            >
              Actualiser
            </Link>
          </>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {candidate ? (
            <Link href={`/candidates/${candidate.slug}`} className="btn btn-primary">
              Retour au profil de {candidate.display_name}
            </Link>
          ) : (
            <Link href="/candidates" className="btn btn-primary">
              Voir les candidates
            </Link>
          )}
        </div>
      </div>

      {!reference && (
        <p className="mt-4 text-center text-xs text-ink-muted">
          Aucune référence de commande fournie.
        </p>
      )}
    </div>
  );
}
