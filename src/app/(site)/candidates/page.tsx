import type { Metadata } from "next";
import { getApprovedCandidates } from "@/lib/candidates";
import { getSettings } from "@/lib/settings";
import { CandidateCard } from "@/components/candidate-card";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = { title: "Les candidates" };

export default async function CandidatesPage() {
  const [settings, candidates] = await Promise.all([getSettings(), getApprovedCandidates()]);

  return (
    <div className="container-page py-14 lg:py-20">
      <header className="max-w-2xl" data-reveal>
        <p className="eyebrow">La sélection</p>
        <h1 className="mt-3 section-title">Les candidates retenues</h1>
        <p className="mt-4 text-ink-soft">
          Chaque profil a été examiné et validé par le comité d&apos;organisation. Découvrez leur
          parcours, leurs photos et soutenez votre favorite.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap items-center gap-4 text-sm text-ink-muted" data-reveal>
        <span>
          {candidates.length} candidate{candidates.length > 1 ? "s" : ""} publiée
          {candidates.length > 1 ? "s" : ""}
        </span>
        <span className="h-1 w-1 rounded-full bg-gold/60" />
        <span className={settings.votingOpen ? "text-success" : ""}>
          {settings.votingOpen ? "Votes du public ouverts" : "Votes du public fermés"}
        </span>
      </div>

      {candidates.length > 0 ? (
        <div
          data-reveal
          className={`mt-8 grid gap-3 sm:mt-10 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 ${
            candidates.length > 1 ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          {candidates.map((candidate) => (
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              showVotes={settings.showVoteCounts}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyState
            title="La sélection est en cours"
            description="Aucune candidate n'est encore publiée. Les profils validés par le comité apparaîtront ici automatiquement."
            actionHref={settings.inscriptionsOpen ? "/inscription" : undefined}
            actionLabel={settings.inscriptionsOpen ? "Déposer ma candidature" : undefined}
          />
        </div>
      )}
    </div>
  );
}
