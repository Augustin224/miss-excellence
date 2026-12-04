import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCandidateBySlug } from "@/lib/candidates";
import { getSettings } from "@/lib/settings";
import { isCinetPayConfigured } from "@/lib/env";
import { getVisitorId, hasLiked } from "@/lib/likes";
import { votePacks } from "@/lib/payments/packs";
import { LikeButton } from "@/components/like-button";
import { VotePacks } from "@/components/vote-packs";
import { ManualVotePacks } from "@/components/manual-vote-packs";
import { ArrowLeftIcon, HeartIcon, MapPinIcon } from "@/components/icons";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const candidate = await getCandidateBySlug(slug);
  return { title: candidate ? candidate.display_name : "Candidate" };
}

export default async function CandidatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [candidate, settings] = await Promise.all([getCandidateBySlug(slug), getSettings()]);

  if (!candidate) notFound();

  const visitorId = await getVisitorId();
  const liked = visitorId ? await hasLiked(candidate.id, visitorId) : false;

  const [mainPhoto, ...otherPhotos] = candidate.photos;

  return (
    <div className="container-page py-8 sm:py-12 lg:py-16">
      <Link
        href="/candidates"
        className="inline-flex items-center gap-2 text-sm text-ink-muted transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Toutes les candidates
      </Link>

      <div className="mt-6 grid gap-8 sm:mt-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="space-y-3 sm:space-y-4">
          <div className="mx-auto w-full max-w-[280px] overflow-hidden border border-sand bg-cream sm:max-w-[420px] lg:max-w-none">
            {mainPhoto ? (
              <img
                src={mainPhoto}
                alt={`Portrait de ${candidate.display_name}`}
                className="aspect-[3/4] w-full object-cover"
              />
            ) : (
              <div className="grid aspect-[3/4] w-full place-items-center text-sm text-ink-muted">
                Photos en cours de mise en ligne
              </div>
            )}
          </div>
          {otherPhotos.length > 0 && (
            <div className="mx-auto grid max-w-[420px] grid-cols-3 gap-2 sm:gap-3 lg:max-w-none">
              {otherPhotos.map((photo, index) => (
                <div key={photo} className="overflow-hidden border border-sand">
                  <img
                    src={photo}
                    alt={`Photo ${index + 2} de ${candidate.display_name}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="eyebrow">Candidate · {settings.contestEdition}</p>
          <h1 className="mt-2 font-serif text-4xl leading-none sm:mt-3 sm:text-5xl">
            {candidate.display_name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-soft sm:mt-4 sm:gap-4">
            <span className="inline-flex items-center gap-1.5">
              <MapPinIcon className="h-4 w-4 text-gold" />
              {candidate.city}
            </span>
            {candidate.age && (
              <>
                <span className="h-1 w-1 rounded-full bg-gold/60" />
                <span>{candidate.age} ans</span>
              </>
            )}
            {candidate.height_cm && (
              <>
                <span className="h-1 w-1 rounded-full bg-gold/60" />
                <span>{candidate.height_cm} cm</span>
              </>
            )}
          </div>

          <div className="mt-5 space-y-3 sm:mt-7">
            <p className="text-[0.95rem] leading-relaxed text-ink-soft sm:text-sm">
              {candidate.bio}
            </p>
          </div>

          {settings.showVoteCounts && (
            <div className="mt-5 border border-sand bg-cream px-4 py-3.5 sm:mt-7 sm:px-5 sm:py-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
                  <HeartIcon className="h-4 w-4 text-bordeaux" />
                  Likes du public
                </span>
                <span className="font-serif text-2xl">
                  {candidate.likeCount}{" "}
                  <span className="text-sm text-ink-muted">
                    {candidate.likeCount > 1 ? "likes" : "like"}
                  </span>
                </span>
              </div>
              {candidate.voteCount > 0 && (
                <p className="mt-1 text-right text-xs text-ink-muted">
                  + {candidate.voteCount} {candidate.voteCount > 1 ? "votes payants" : "vote payant"}
                </p>
              )}
            </div>
          )}

          <div className="mt-6">
            <LikeButton
              candidateId={candidate.id}
              candidateName={candidate.display_name}
              initialCount={candidate.likeCount}
              initialLiked={liked}
              votingOpen={settings.votingOpen}
            />
          </div>

          {settings.votingOpen && settings.paidVotingOpen && isCinetPayConfigured && (
            <div className="mt-6">
              <VotePacks
                candidateId={candidate.id}
                candidateName={candidate.display_name}
                packs={votePacks}
              />
            </div>
          )}

          {settings.votingOpen && settings.paidVotingOpen && !isCinetPayConfigured && (
            <div className="mt-6">
              <ManualVotePacks
                candidateId={candidate.id}
                candidateName={candidate.display_name}
                packs={votePacks}
              />
            </div>
          )}

          <p className="mt-5 text-xs leading-relaxed text-ink-muted">
            Un like gratuit par personne et par candidate, sans inscription. Les votes payants
            s&apos;ajoutent aux likes et comptent aussi dans le classement.
          </p>
        </div>
      </div>
    </div>
  );
}
