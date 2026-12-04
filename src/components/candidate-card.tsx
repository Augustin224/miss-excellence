import Link from "next/link";
import { HeartIcon } from "@/components/icons";
import { initials } from "@/lib/format";
import type { PublicCandidateView } from "@/lib/candidates";

export function CandidateCard({
  candidate,
  showVotes,
}: {
  candidate: PublicCandidateView;
  showVotes: boolean;
}) {
  const photo = candidate.photos[0];

  return (
    <Link
      href={`/candidates/${candidate.slug}`}
      className="card group overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-soft"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-cream">
        {photo ? (
          <img
            src={photo}
            alt={`Portrait de ${candidate.display_name}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-cream">
            <span className="font-serif text-6xl text-gold/60">{initials(candidate.display_name)}</span>
          </div>
        )}
        {showVotes && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 border border-sand/80 bg-ivory/95 px-2.5 py-1 text-[0.68rem] font-semibold text-ink sm:bottom-4 sm:left-4 sm:px-3 sm:py-1.5">
            <HeartIcon className="h-3.5 w-3.5 text-bordeaux" />
            {candidate.likeCount} {candidate.likeCount > 1 ? "likes" : "like"}
            {candidate.voteCount > 0 && (
              <span className="text-ink-muted">· +{candidate.voteCount}</span>
            )}
          </span>
        )}
      </div>
      <div className="p-3.5 sm:p-5">
        <h3 className="font-serif text-lg leading-tight sm:text-2xl">{candidate.display_name}</h3>
        <p className="mt-1 text-xs text-ink-muted sm:text-sm">
          {candidate.city}
          {candidate.age ? ` · ${candidate.age} ans` : ""}
        </p>
        <span className="mt-3 inline-flex items-center gap-2 text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-gold sm:mt-4 sm:text-[0.7rem] sm:tracking-[0.18em]">
          Découvrir
          <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  );
}
