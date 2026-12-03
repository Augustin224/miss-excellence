import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { env } from "@/lib/env";
import type { Criterion } from "@/lib/types";
import { updateSettingAction } from "../actions";

export const metadata: Metadata = { title: "Résultats" };

type JuryResult = {
  candidate_id: string;
  jury_count: number | string;
  weighted_score: number | string;
};

export default async function AdminResultatsPage() {
  const supabase = await createClient();
  const settings = await getSettings();

  const [{ data: candidates }, { data: totals }, { data: criteria }] = await Promise.all([
    supabase
      .from("candidates")
      .select("id, display_name, city")
      .eq("status", "approved")
      .order("display_name", { ascending: true }),
    supabase.from("candidate_vote_totals").select("candidate_id, vote_count"),
    supabase
      .from("criteria")
      .select("id, label, description, weight, position, active")
      .order("position", { ascending: true }),
  ]);

  let juryResults: JuryResult[] = [];
  if (env.serviceRoleKey) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("candidate_jury_results")
        .select("candidate_id, jury_count, weighted_score");
      juryResults = (data ?? []) as JuryResult[];
    } catch {
      juryResults = [];
    }
  }

  const votesById = new Map(
    (totals ?? []).map((row) => [row.candidate_id as string, Number(row.vote_count)]),
  );
  const candidateById = new Map((candidates ?? []).map((candidate) => [candidate.id, candidate]));

  const publicRanking = [...(candidates ?? [])].sort(
    (a, b) => (votesById.get(b.id) ?? 0) - (votesById.get(a.id) ?? 0),
  );

  const juryRanking = juryResults
    .filter((row) => candidateById.has(row.candidate_id))
    .map((row) => ({
      candidate: candidateById.get(row.candidate_id)!,
      score: Number(row.weighted_score),
      juryCount: Number(row.jury_count),
    }))
    .sort((a, b) => b.score - a.score);

  const activeCriteria = ((criteria ?? []) as Criterion[]).filter((criterion) => criterion.active);

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Délibérations</p>
          <h1 className="mt-2 font-serif text-4xl">Résultats</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Le classement du public et les moyennes pondérées du jury. Les notes du jury restent
            confidentielles et ne sont jamais publiées.
          </p>
        </div>
        <form action={updateSettingAction}>
          <input type="hidden" name="key" value="show_public_ranking" />
          <input type="hidden" name="value" value={settings.showPublicRanking ? "false" : "true"} />
          <button type="submit" className="btn btn-primary btn-sm">
            {settings.showPublicRanking
              ? "Dépublier le classement public"
              : "Publier le classement public"}
          </button>
        </form>
      </header>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">Classement du public</h2>
            <span className="text-xs text-ink-muted">
              {settings.showVoteCounts ? "compteurs visibles" : "compteurs masqués"}
            </span>
          </div>

          {publicRanking.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream/70 px-4 py-3 text-sm text-ink-soft">
              Aucune candidate publiée.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-sand">
              {publicRanking.map((candidate, index) => (
                <li key={candidate.id} className="flex items-center gap-4 py-3">
                  <span className={`w-6 font-serif text-xl ${index < 3 ? "text-gold" : "text-ink-muted"}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{candidate.display_name}</p>
                    <p className="text-xs text-ink-muted">{candidate.city}</p>
                  </div>
                  <span className="font-serif text-xl">{votesById.get(candidate.id) ?? 0}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">Classement du jury</h2>
            <span className="badge border border-bordeaux/20 bg-bordeaux/5 text-bordeaux">
              Confidentiel
            </span>
          </div>

          {juryRanking.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream/70 px-4 py-3 text-sm text-ink-soft">
              Aucune note enregistrée pour le moment.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-sand">
              {juryRanking.map((row, index) => (
                <li key={row.candidate.id} className="flex items-center gap-4 py-3">
                  <span className={`w-6 font-serif text-xl ${index < 3 ? "text-gold" : "text-ink-muted"}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{row.candidate.display_name}</p>
                    <p className="text-xs text-ink-muted">
                      {row.juryCount} juré{row.juryCount > 1 ? "s" : ""} ayant noté
                    </p>
                  </div>
                  <span className="font-serif text-xl">
                    {row.score.toFixed(2)}
                    <span className="ml-1 text-xs text-ink-muted">/10</span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-4 border-t border-sand pt-4 text-xs leading-relaxed text-ink-muted">
            Moyenne pondérée = Σ(note × coefficient) / Σ(coefficients), sur les critères actifs.
          </p>
        </section>
      </div>

      <section className="card mt-6 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Barème appliqué</h2>
          <span className="text-xs text-ink-muted">{activeCriteria.length} critères actifs</span>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {activeCriteria.map((criterion) => (
            <li
              key={criterion.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-sand px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium">{criterion.label}</p>
                <p className="text-xs text-ink-muted">{criterion.description}</p>
              </div>
              <span className="badge border border-gold/30 bg-gold/10 text-gold">
                ×{criterion.weight}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
