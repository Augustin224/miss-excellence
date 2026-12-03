import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSignedPhotoUrls } from "@/lib/photos";
import { initials } from "@/lib/format";
import { EmptyState } from "@/components/empty-state";
import type { CandidatePhoto, Criterion } from "@/lib/types";

export const metadata: Metadata = { title: "Espace jury" };

interface JuryCandidate {
  id: string;
  display_name: string;
  city: string;
  age: number | null;
}

export default async function JuryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const profile = await requireRole("jury");
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: candidatesData }, { data: criteriaData }, { data: scoresData }] =
    await Promise.all([
      supabase
        .from("candidates")
        .select("id, display_name, city, age")
        .eq("status", "approved")
        .order("display_name", { ascending: true }),
      supabase
        .from("criteria")
        .select("id, label, description, weight, position, active")
        .eq("active", true)
        .order("position", { ascending: true }),
      supabase.from("scores").select("candidate_id, criterion_id, score").eq("jury_id", profile.id),
    ]);

  const candidates = (candidatesData ?? []) as JuryCandidate[];
  const criteria = (criteriaData ?? []) as Criterion[];
  const scores = (scoresData ?? []) as {
    candidate_id: string;
    criterion_id: string;
    score: number;
  }[];

  const weightById = new Map(criteria.map((criterion) => [criterion.id, criterion.weight]));
  const totalWeight = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);

  const scoresByCandidate = new Map<
    string,
    { scored: number; weighted: number; weight: number }
  >();
  for (const row of scores) {
    const weight = weightById.get(row.criterion_id);
    if (!weight) continue;
    const entry =
      scoresByCandidate.get(row.candidate_id) ?? { scored: 0, weighted: 0, weight: 0 };
    entry.scored += 1;
    entry.weighted += row.score * weight;
    entry.weight += weight;
    scoresByCandidate.set(row.candidate_id, entry);
  }

  const ids = candidates.map((candidate) => candidate.id);
  let photosByCandidate = new Map<string, string>();
  if (ids.length > 0) {
    const { data: photoRows } = await supabase
      .from("candidate_photos")
      .select("id, candidate_id, storage_path, position")
      .in("candidate_id", ids)
      .order("position", { ascending: true });
    const photos = (photoRows ?? []) as CandidatePhoto[];
    const urlMap = await getSignedPhotoUrls(photos.map((photo) => photo.storage_path));
    photosByCandidate = photos.reduce((map, photo) => {
      if (!map.has(photo.candidate_id)) {
        const url = urlMap.get(photo.storage_path);
        if (url) map.set(photo.candidate_id, url);
      }
      return map;
    }, new Map<string, string>());
  }

  if (!criteria.length) {
    return (
      <EmptyState
        title="Le barème n'est pas encore prêt"
        description="L'administration doit définir les critères de notation avant que le jury puisse évaluer les candidates."
      />
    );
  }

  if (!candidates.length) {
    return (
      <EmptyState
        title="Aucune candidate publiée"
        description="Les candidatures approuvées par l'administration apparaîtront ici pour être évaluées."
      />
    );
  }

  const error = params.error === "candidate" ? "Cette candidate n'est plus disponible." : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Espace jury</p>
          <h1 className="section-title mt-2">Candidates à évaluer</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Bonjour {profile.full_name}. Notez chaque candidate selon le barème officiel.
            Votre moyenne pondérée est calculée automatiquement.
          </p>
        </div>
        <p className="text-xs text-ink-muted">
          {criteria.length} critère{criteria.length > 1 ? "s" : ""} · note sur 10
        </p>
      </div>

      {error && (
        <p className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {candidates.map((candidate) => {
          const entry = scoresByCandidate.get(candidate.id);
          const scored = entry?.scored ?? 0;
          const average =
            entry && entry.weight > 0 ? entry.weighted / entry.weight : null;
          const photo = photosByCandidate.get(candidate.id);
          const progress = Math.round((scored / criteria.length) * 100);

          return (
            <Link
              key={candidate.id}
              href={`/jury/candidates/${candidate.id}`}
              className="card group flex gap-4 overflow-hidden p-4 transition hover:border-gold/40"
            >
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-cream">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo}
                    alt={candidate.display_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,#f4efe6,#e8e0d2)] font-serif text-xl text-gold">
                    {initials(candidate.display_name)}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl leading-tight">{candidate.display_name}</h2>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {candidate.city}
                      {candidate.age ? ` · ${candidate.age} ans` : ""}
                    </p>
                  </div>
                  <span className="badge border border-sand bg-cream text-ink-soft">
                    {scored}/{criteria.length}
                  </span>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand">
                  <div
                    className="h-full rounded-full bg-gold transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-ink-muted">
                    {average === null ? "Pas encore notée" : "Moyenne pondérée"}
                  </span>
                  <span className="font-serif text-lg text-bordeaux">
                    {average === null ? "—" : `${average.toFixed(2)}/10`}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <p className="text-xs leading-relaxed text-ink-muted">
        Le barème appliqué représente {totalWeight} points de pondération cumulés. Vous pouvez
        revenir modifier vos notes tant que la candidate reste publiée.
      </p>
    </div>
  );
}
