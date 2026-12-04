import type { Metadata } from "next";
import Link from "next/link";
import { getApprovedCandidates } from "@/lib/candidates";
import { getSettings } from "@/lib/settings";
import { EmptyState } from "@/components/empty-state";
import { initials } from "@/lib/format";

export const metadata: Metadata = { title: "Classement du public" };

export default async function ClassementPage() {
  const [settings, candidates] = await Promise.all([getSettings(), getApprovedCandidates()]);
  const published = settings.showPublicRanking && settings.showVoteCounts;
  const ranked = [...candidates].sort(
    (a, b) => b.likeCount + b.voteCount - (a.likeCount + a.voteCount),
  );

  return (
    <div className="container-page py-14 lg:py-20">
      <header className="max-w-2xl" data-reveal>
        <p className="eyebrow">Le public</p>
        <h1 className="mt-3 section-title">Classement du public</h1>
        <p className="mt-4 text-ink-soft">
          Suivez la progression des candidates au fil des likes. Un like par personne et par
          candidate, sans inscription.
        </p>
      </header>

      {!published ? (
        <div className="mt-10">
          <EmptyState
            title="Classement pas encore publié"
            description="Le comité publiera le classement du public à l'issue de la période de vote. En attendant, découvrez les candidates et préparez votre choix."
            actionHref="/candidates"
            actionLabel="Découvrir les candidates"
          />
        </div>
      ) : ranked.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Aucun vote pour le moment"
            description="Les candidates validées apparaîtront ici dès leur publication. Revenez bientôt."
            actionHref="/candidates"
            actionLabel="Voir les candidates"
          />
        </div>
      ) : (
        <div className="mt-12 space-y-3">
          {ranked.map((candidate, index) => {
            const photo = candidate.photos[0];
            return (
              <Link
                key={candidate.id}
                href={`/candidates/${candidate.slug}`}
                data-reveal
                className={`card flex items-center ${index === 1 ? "d1" : index === 2 ? "d2" : ""} gap-4 px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-soft sm:gap-6 sm:px-6 sm:py-4`}
              >
                <span
                  className={`w-8 shrink-0 text-center font-serif text-2xl ${
                    index < 3 ? "text-gold" : "text-ink-muted"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-cream sm:h-16 sm:w-16">
                  {photo ? (
                    <img src={photo} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="grid h-full w-full place-items-center font-serif text-lg text-gold/70">
                      {initials(candidate.display_name)}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-serif text-xl leading-tight">
                    {candidate.display_name}
                  </span>
                  <span className="block text-sm text-ink-muted">
                    {candidate.city}
                    {candidate.age ? ` · ${candidate.age} ans` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-serif text-2xl">{candidate.likeCount}</span>
                  <span className="block text-[0.65rem] uppercase tracking-[0.16em] text-ink-muted">
                    {candidate.likeCount > 1 ? "likes" : "like"}
                  </span>
                  {candidate.voteCount > 0 && (
                    <span className="mt-0.5 block text-[0.65rem] text-gold">
                      + {candidate.voteCount} {candidate.voteCount > 1 ? "votes" : "vote"}
                    </span>
                  )}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
