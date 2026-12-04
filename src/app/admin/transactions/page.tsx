import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isCinetPayConfigured } from "@/lib/env";
import { formatDateTimeFr } from "@/lib/format";
import { formatGnf } from "@/lib/payments/packs";
import { EmptyState } from "@/components/empty-state";
import { approveManualOrderAction, rejectManualOrderAction } from "./actions";

export const metadata: Metadata = { title: "Transactions" };

type OrderRow = {
  reference: string;
  email: string;
  votes: number;
  amount: number;
  currency: string;
  provider: string;
  provider_ref: string | null;
  status: "pending" | "paid" | "failed";
  created_at: string;
  paid_at: string | null;
  candidates: { display_name: string } | { display_name: string }[] | null;
};

const statusStyles: Record<OrderRow["status"], { label: string; className: string }> = {
  paid: { label: "Payé", className: "bg-success/10 text-success border border-success/20" },
  pending: { label: "En attente", className: "bg-warning/10 text-warning border border-warning/20" },
  failed: { label: "Échoué", className: "bg-danger/10 text-danger border border-danger/20" },
};

function candidateName(order: OrderRow) {
  const embed = order.candidates;
  if (Array.isArray(embed)) return embed[0]?.display_name ?? "—";
  return embed?.display_name ?? "—";
}

function providerLabel(provider: string) {
  return provider === "manual" ? "Paiement manuel" : "CinetPay";
}

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ credited?: string; rejected?: string; error?: string }>;
}) {
  const flags = await searchParams;
  if (!env.serviceRoleKey) {
    return (
      <EmptyState
        title="Service role manquant"
        description="Renseignez SUPABASE_SERVICE_ROLE_KEY pour consulter les transactions."
      />
    );
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("vote_orders")
    .select(
      "reference, email, votes, amount, currency, provider, provider_ref, status, created_at, paid_at, candidates(display_name)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const orders = (data ?? []) as OrderRow[];
  const paid = orders.filter((order) => order.status === "paid");
  const collected = paid.reduce((sum, order) => sum + Number(order.amount), 0);
  const votesSold = paid.reduce((sum, order) => sum + Number(order.votes), 0);
  const pending = orders.filter((order) => order.status === "pending").length;

  const flash =
    flags.credited === "adjusted"
      ? {
          tone: "success",
          text: "Paiement validé : le nombre de votes a été calculé d'après le montant réellement reçu.",
        }
      : flags.credited
        ? { tone: "success", text: "Paiement validé, les votes ont été crédités." }
        : flags.rejected
          ? { tone: "muted", text: "Commande rejetée. Aucun vote crédité." }
          : flags.error === "amount"
            ? {
                tone: "danger",
                text: "Montant invalide : saisissez un montant correspondant à un pack (5 000, 20 000 ou 35 000 GNF). Aucun vote n'a été crédité.",
              }
            : flags.error
              ? { tone: "danger", text: "L'opération n'a pas pu aboutir. Vérifiez la commande." }
              : null;

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Paiements</p>
          <h1 className="mt-2 font-serif text-4xl">Transactions</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Achats de votes réglés par mobile money ou carte. Les commandes Mobile Money sont à
            vérifier avant validation ; les paiements CinetPay sont confirmés automatiquement.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span
            className={`badge ${
              isCinetPayConfigured
                ? "border border-success/25 bg-success/10 text-success"
                : "border border-ink/10 bg-cream text-ink-muted"
            }`}
          >
            CinetPay {isCinetPayConfigured ? "configuré" : "non configuré"}
          </span>
          <span className="badge border border-gold/30 bg-gold/10 text-gold">
            Mobile Money actif
          </span>
        </div>
      </header>

      {flash && (
        <p
          className={`mt-5 border px-4 py-3 text-sm ${
            flash.tone === "success"
              ? "border-success/25 bg-success/10 text-success"
              : flash.tone === "danger"
                ? "border-danger/25 bg-danger/10 text-danger"
                : "border-sand bg-cream text-ink-soft"
          }`}
        >
          {flash.text}
        </p>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Encaissé
          </p>
          <p className="mt-2 font-serif text-3xl">{formatGnf(collected)}</p>
          <p className="mt-1 text-xs text-ink-muted">{paid.length} paiements confirmés</p>
        </div>
        <div className="card p-5">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Votes vendus
          </p>
          <p className="mt-2 font-serif text-3xl">{votesSold}</p>
          <p className="mt-1 text-xs text-ink-muted">Après validation des paiements</p>
        </div>
        <div className="card p-5">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            En attente
          </p>
          <p className="mt-2 font-serif text-3xl">{pending}</p>
          <p className="mt-1 text-xs text-ink-muted">À vérifier par le comité</p>
        </div>
        <div className="card p-5">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Commandes
          </p>
          <p className="mt-2 font-serif text-3xl">{orders.length}</p>
          <p className="mt-1 text-xs text-ink-muted">100 dernières</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Aucune transaction"
            description="Les achats de votes apparaîtront ici dès qu'un visiteur paiera par mobile money ou carte."
          />
        </div>
      ) : (
        <section className="card mt-8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="border-b border-sand bg-cream/50 text-[0.62rem] uppercase tracking-[0.16em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Référence</th>
                  <th className="px-5 py-3 font-semibold">Candidate</th>
                  <th className="px-5 py-3 font-semibold">E-mail</th>
                  <th className="px-5 py-3 font-semibold">Moyen</th>
                  <th className="px-5 py-3 font-semibold">N° transaction</th>
                  <th className="px-5 py-3 font-semibold">Votes</th>
                  <th className="px-5 py-3 font-semibold">Montant</th>
                  <th className="px-5 py-3 font-semibold">Statut</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {orders.map((order) => {
                  const style = statusStyles[order.status] ?? statusStyles.pending;
                  const isManualPending = order.provider === "manual" && order.status === "pending";
                  return (
                    <tr key={order.reference}>
                      <td className="px-5 py-3 font-mono text-xs text-ink-soft">{order.reference}</td>
                      <td className="px-5 py-3">{candidateName(order)}</td>
                      <td className="px-5 py-3 break-all text-ink-soft">{order.email}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{providerLabel(order.provider)}</td>
                      <td className="px-5 py-3 font-mono text-xs break-all text-ink-soft">
                        {order.provider_ref ?? "—"}
                      </td>
                      <td className="px-5 py-3">{order.votes}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        {formatGnf(Number(order.amount))}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`badge ${style.className}`}>{style.label}</span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-xs text-ink-muted">
                        {formatDateTimeFr(order.paid_at ?? order.created_at)}
                      </td>
                      <td className="px-5 py-3">
                        {isManualPending ? (
                          <div className="space-y-2">
                            <p className="text-[0.68rem] text-ink-muted">
                              Attendu : <span className="font-medium text-ink">{formatGnf(Number(order.amount))}</span>{" "}
                              pour {order.votes} {order.votes > 1 ? "votes" : "vote"}
                            </p>
                            <form action={approveManualOrderAction} className="flex flex-wrap items-end gap-2">
                              <input type="hidden" name="reference" value={order.reference} />
                              <label className="block">
                                <span className="mb-1 block text-[0.6rem] uppercase tracking-[0.14em] text-ink-muted">
                                  Montant réellement reçu (GNF)
                                </span>
                                <input
                                  type="number"
                                  name="amountReceived"
                                  required
                                  min={1}
                                  step={1}
                                  inputMode="numeric"
                                  placeholder="Lire le reçu"
                                  autoComplete="off"
                                  className="w-32 border border-sand bg-ivory px-2 py-1 text-sm text-ink focus:border-gold focus:outline-none"
                                />
                                <span className="mt-1 block text-[0.6rem] text-ink-muted">
                                  Ne pas recopier l&apos;attendu : 5 000 = 1 vote, 20 000 = 5, 35 000
                                  = 10.
                                </span>
                              </label>
                              <button
                                type="submit"
                                className="badge border border-success/30 bg-success/10 text-success transition hover:bg-success/20"
                              >
                                Valider
                              </button>
                            </form>
                            <form action={rejectManualOrderAction}>
                              <input type="hidden" name="reference" value={order.reference} />
                              <button
                                type="submit"
                                className="badge border border-danger/30 bg-danger/10 text-danger transition hover:bg-danger/20"
                              >
                                Rejeter
                              </button>
                            </form>
                          </div>
                        ) : (
                          <span className="text-xs text-ink-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="mt-5 text-xs leading-relaxed text-ink-muted">
        Le nombre de votes est calculé d&apos;après le montant réellement reçu : 5 000 GNF = 1 vote,
        20 000 GNF = 5 votes, 35 000 GNF = 10 votes. Saisissez le montant lu sur le reçu, sans
        recopier l&apos;attendu. Un identifiant de transaction ne peut être utilisé qu&apos;une seule
        fois. Les commandes CinetPay sont confirmées automatiquement par leur notification.
      </p>
    </div>
  );
}
