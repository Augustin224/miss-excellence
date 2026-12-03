import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isCinetPayConfigured } from "@/lib/env";
import { formatDateTimeFr } from "@/lib/format";
import { formatGnf } from "@/lib/payments/packs";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = { title: "Transactions" };

type OrderRow = {
  reference: string;
  email: string;
  votes: number;
  amount: number;
  currency: string;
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

export default async function AdminTransactionsPage() {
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
      "reference, email, votes, amount, currency, status, created_at, paid_at, candidates(display_name)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const orders = (data ?? []) as OrderRow[];
  const paid = orders.filter((order) => order.status === "paid");
  const collected = paid.reduce((sum, order) => sum + Number(order.amount), 0);
  const votesSold = paid.reduce((sum, order) => sum + Number(order.votes), 0);
  const pending = orders.filter((order) => order.status === "pending").length;

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Paiements</p>
          <h1 className="mt-2 font-serif text-4xl">Transactions</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Achats de votes réglés par mobile money ou carte via CinetPay. Les 100 dernières
            commandes sont affichées.
          </p>
        </div>
        <span
          className={`badge ${
            isCinetPayConfigured
              ? "border border-success/25 bg-success/10 text-success"
              : "border border-ink/10 bg-cream text-ink-muted"
          }`}
        >
          CinetPay {isCinetPayConfigured ? "configuré" : "non configuré"}
        </span>
      </header>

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
          <p className="mt-1 text-xs text-ink-muted">Crédités automatiquement</p>
        </div>
        <div className="card p-5">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            En attente
          </p>
          <p className="mt-2 font-serif text-3xl">{pending}</p>
          <p className="mt-1 text-xs text-ink-muted">Non confirmées par CinetPay</p>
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
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="border-b border-sand bg-cream/50 text-[0.62rem] uppercase tracking-[0.16em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Référence</th>
                  <th className="px-5 py-3 font-semibold">Candidate</th>
                  <th className="px-5 py-3 font-semibold">E-mail</th>
                  <th className="px-5 py-3 font-semibold">Votes</th>
                  <th className="px-5 py-3 font-semibold">Montant</th>
                  <th className="px-5 py-3 font-semibold">Statut</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {orders.map((order) => {
                  const style = statusStyles[order.status] ?? statusStyles.pending;
                  return (
                    <tr key={order.reference}>
                      <td className="px-5 py-3 font-mono text-xs text-ink-soft">{order.reference}</td>
                      <td className="px-5 py-3">{candidateName(order)}</td>
                      <td className="px-5 py-3 break-all text-ink-soft">{order.email}</td>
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="mt-5 text-xs leading-relaxed text-ink-muted">
        Une commande « en attente » est confirmée automatiquement par la notification CinetPay. En
        cas de doute, vérifiez la transaction dans le tableau de bord CinetPay avant toute
        intervention manuelle.
      </p>
    </div>
  );
}
