import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSignedPhotoUrls } from "@/lib/photos";
import { initials } from "@/lib/format";
import { ArrowLeftIcon, MapPinIcon } from "@/components/icons";
import type { CandidatePhoto, Criterion } from "@/lib/types";
import { ScoreForm } from "./score-form";

export const metadata: Metadata = { title: "Évaluation" };

const FEEDBACK: Record<string, { tone: "success" | "danger"; message: string }> = {
  saved: { tone: "success", message: "Vos notes ont bien été enregistrées." },
  incomplete: { tone: "danger", message: "Merci de noter chaque critère avant d'enregistrer." },
  invalid: { tone: "danger", message: "Chaque note doit être comprise entre 0 et 10." },
  save: { tone: "danger", message: "L'enregistrement a échoué. Merci de réessayer." },
  no_criteria: {
    tone: "danger",
    message: "Aucun critère actif n'est défini pour le moment.",
  },
};

export default async function JuryCandidatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const profile = await requireRole("jury");
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, display_name, city, age, bio, height_cm")
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();

  if (!candidate) notFound();

  const [{ data: photoRows }, { data: criteriaData }, { data: scoreRows }] = await Promise.all([
    supabase
      .from("candidate_photos")
      .select("id, candidate_id, storage_path, position")
      .eq("candidate_id", candidate.id)
      .order("position", { ascending: true }),
    supabase
      .from("criteria")
      .select("id, label, description, weight, position, active")
      .eq("active", true)
      .order("position", { ascending: true }),
    supabase
      .from("scores")
      .select("criterion_id, score, comment")
      .eq("jury_id", profile.id)
      .eq("candidate_id", candidate.id),
  ]);

  const photos = (photoRows ?? []) as CandidatePhoto[];
  const criteria = (criteriaData ?? []) as Criterion[];
  const urlMap = await getSignedPhotoUrls(photos.map((photo) => photo.storage_path));
  const photoUrls = photos
    .map((photo) => urlMap.get(photo.storage_path))
    .filter((url): url is string => Boolean(url));

  const initial: Record<string, { score: number | null; comment: string }> = {};
  for (const row of (scoreRows ?? []) as {
    criterion_id: string;
    score: number | null;
    comment: string | null;
  }[]) {
    initial[row.criterion_id] = {
      score: row.score,
      comment: row.comment ?? "",
    };
  }

  const feedbackKey =
    typeof query.saved === "string"
      ? "saved"
      : typeof query.error === "string"
        ? query.error
        : null;
  const feedback = feedbackKey ? FEEDBACK[feedbackKey] : undefined;

  return (
    <div className="space-y-8">
      <Link
        href="/jury"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Retour aux candidates
      </Link>

      {feedback && (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.tone === "success"
              ? "border-success/20 bg-success/5 text-success"
              : "border-danger/20 bg-danger/5 text-danger"
          }`}
        >
          {feedback.message}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr]">
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <div className="grid aspect-[4/5] w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,#f4efe6,#e8e0d2)]">
              {photoUrls[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrls[0]}
                  alt={candidate.display_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-serif text-5xl text-gold">
                  {initials(candidate.display_name)}
                </span>
              )}
            </div>
            {photoUrls.length > 1 && (
              <div className="grid grid-cols-4 gap-1 p-1">
                {photoUrls.slice(1, 5).map((url) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={url}
                    src={url}
                    alt=""
                    className="aspect-square w-full rounded object-cover"
                  />
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <h1 className="font-serif text-2xl leading-tight">{candidate.display_name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft">
              <MapPinIcon className="h-4 w-4 text-gold" />
              {candidate.city}
              {candidate.age ? ` · ${candidate.age} ans` : ""}
            </p>
            {candidate.height_cm && (
              <p className="mt-1 text-sm text-ink-soft">Taille : {candidate.height_cm} cm</p>
            )}
            {candidate.bio && (
              <>
                <div className="rule my-4" />
                <p className="text-sm leading-relaxed text-ink-soft">{candidate.bio}</p>
              </>
            )}
          </div>
        </aside>

        <div>
          <div className="mb-6">
            <p className="eyebrow">Notation</p>
            <h2 className="section-title mt-2">Évaluation de la candidate</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
              Attribuez une note sur 10 à chaque critère. La pondération est appliquée
              automatiquement pour obtenir une moyenne sur 10.
            </p>
          </div>

          {criteria.length === 0 ? (
            <p className="rounded-xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm text-warning">
              Le barème n&apos;est pas encore défini. Contactez l&apos;administration.
            </p>
          ) : (
            <ScoreForm candidateId={candidate.id} criteria={criteria} initial={initial} />
          )}
        </div>
      </div>
    </div>
  );
}
