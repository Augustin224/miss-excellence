import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { formatDateFr } from "@/lib/format";
import { updateSettingAction } from "./actions";

export const metadata: Metadata = { title: "Vue d'ensemble" };

function SettingToggle({
  settingKey,
  label,
  description,
  enabled,
}: {
  settingKey: string;
  label: string;
  description: string;
  enabled: boolean;
}) {
  return (
    <form
      action={updateSettingAction}
      className="flex items-center justify-between gap-6 border-b border-sand py-4 last:border-b-0"
    >
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{description}</p>
      </div>
      <input type="hidden" name="key" value={settingKey} />
      <input type="hidden" name="value" value={enabled ? "false" : "true"} />
      <button
        type="submit"
        className={`badge shrink-0 ${
          enabled
            ? "border border-success/25 bg-success/10 text-success"
            : "border border-ink/10 bg-cream text-ink-muted"
        }`}
        title={enabled ? "Cliquer pour désactiver" : "Cliquer pour activer"}
      >
        {enabled ? "Activé" : "Désactivé"}
      </button>
    </form>
  );
}

function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
}) {
  const inner = (
    <div className="card h-full p-5">
      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
        {label}
      </p>
      <p className="mt-2 font-serif text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export default async function AdminHomePage() {
  const supabase = await createClient();
  const settings = await getSettings();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [
    pending,
    approved,
    juryCount,
    criteriaCount,
    totalVotes,
    recentVotes,
    recentApplications,
  ] = await Promise.all([
    supabase.from("candidates").select("id", { count: "exact", head: true }).eq("status", "submitted"),
    supabase.from("candidates").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "jury"),
    supabase.from("criteria").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("votes").select("id", { count: "exact", head: true }),
    supabase
      .from("votes")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since),
    supabase
      .from("candidates")
      .select("id, display_name, city, created_at, status")
      .eq("status", "submitted")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Pilotage</p>
          <h1 className="mt-2 font-serif text-4xl">Vue d&apos;ensemble</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Suivi des candidatures, des votes du public et de l&apos;évaluation du jury.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`badge ${
              settings.votingOpen
                ? "border border-success/25 bg-success/10 text-success"
                : "border border-ink/10 bg-cream text-ink-muted"
            }`}
          >
            Votes {settings.votingOpen ? "ouverts" : "fermés"}
          </span>
          <Link href="/" className="btn btn-outline btn-sm">
            Voir le site
          </Link>
        </div>
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Candidatures à examiner"
          value={pending.count ?? 0}
          hint="En attente de décision"
          href="/admin/candidatures"
        />
        <StatCard
          label="Candidates publiées"
          value={approved.count ?? 0}
          hint="Visibles et votables"
          href="/admin/candidatures?status=approved"
        />
        <StatCard
          label="Votes du public"
          value={totalVotes.count ?? 0}
          hint={`${recentVotes.count ?? 0} sur les dernières 24 h`}
        />
        <StatCard
          label="Membres du jury"
          value={juryCount.count ?? 0}
          hint={`${criteriaCount.count ?? 0} critères actifs`}
          href="/admin/jury"
        />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl">Dernières candidatures</h2>
            <Link
              href="/admin/candidatures"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-bordeaux hover:text-bordeaux-deep"
            >
              Tout voir →
            </Link>
          </div>

          {(recentApplications.data ?? []).length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream/70 px-4 py-3 text-sm text-ink-soft">
              Aucune candidature en attente d&apos;examen.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-sand">
              {(recentApplications.data ?? []).map((candidate) => (
                <li key={candidate.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{candidate.display_name}</p>
                    <p className="text-xs text-ink-muted">
                      {candidate.city} · déposée le {formatDateFr(candidate.created_at)}
                    </p>
                  </div>
                  <Link
                    href={`/admin/candidatures/${candidate.id}`}
                    className="btn btn-outline btn-sm shrink-0"
                  >
                    Examiner
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <h2 className="font-serif text-2xl">Pilotage du concours</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Les changements sont immédiats sur le site public.
          </p>
          <div className="mt-4">
            <SettingToggle
              settingKey="voting_open"
              label="Vote du public"
              description="Ouvre ou ferme les votes sur toutes les candidates publiées."
              enabled={settings.votingOpen}
            />
            <SettingToggle
              settingKey="paid_voting_open"
              label="Votes payants"
              description="Autorise l'achat de votes (Orange Money, MTN MoMo, cartes) via CinetPay."
              enabled={settings.paidVotingOpen}
            />
            <SettingToggle
              settingKey="inscriptions_open"
              label="Candidatures"
              description="Autorise ou bloque le dépôt de nouveaux dossiers."
              enabled={settings.inscriptionsOpen}
            />
            <SettingToggle
              settingKey="show_vote_counts"
              label="Compteurs de votes"
              description="Affiche le nombre de votes sur les profils publics."
              enabled={settings.showVoteCounts}
            />
            <SettingToggle
              settingKey="show_public_ranking"
              label="Classement public"
              description="Publie la page de classement du public."
              enabled={settings.showPublicRanking}
            />
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link href="/admin/candidatures" className="card p-5 transition hover:shadow-soft">
          <p className="text-sm font-medium">Examiner les candidatures</p>
          <p className="mt-1 text-xs text-ink-muted">Valider, rejeter et motiver les décisions.</p>
        </Link>
        <Link href="/admin/criteres" className="card p-5 transition hover:shadow-soft">
          <p className="text-sm font-medium">Ajuster le barème</p>
          <p className="mt-1 text-xs text-ink-muted">Libellés, coefficients et ordre des critères.</p>
        </Link>
        <Link href="/admin/resultats" className="card p-5 transition hover:shadow-soft">
          <p className="text-sm font-medium">Consulter les résultats</p>
          <p className="mt-1 text-xs text-ink-muted">Votes du public et moyennes pondérées du jury.</p>
        </Link>
      </div>
    </div>
  );
}
