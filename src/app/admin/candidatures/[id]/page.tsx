import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { getSignedPhotoUrls } from "@/lib/photos";
import { formatDateFr } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { ArrowLeftIcon, HeartIcon } from "@/components/icons";
import { approveCandidateAction, rejectCandidateAction } from "../../actions";
import type { CandidatePhoto, CandidateDetails } from "@/lib/types";

export const metadata: Metadata = { title: "Examen d'une candidature" };

export default async function AdminCandidatureDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: candidate } = await supabase
    .from("candidates")
    .select(
      "id, user_id, slug, display_name, city, age, bio, height_cm, status, rejection_reason, created_at, approved_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (!candidate) notFound();

  const [{ data: details }, { data: photoRows }, { data: total }] = await Promise.all([
    supabase
      .from("candidate_details")
      .select("candidate_id, first_name, last_name, phone, birth_date, address, instagram, motivation")
      .eq("candidate_id", candidate.id)
      .maybeSingle(),
    supabase
      .from("candidate_photos")
      .select("id, candidate_id, storage_path, position")
      .eq("candidate_id", candidate.id)
      .order("position", { ascending: true }),
    supabase
      .from("candidate_vote_totals")
      .select("vote_count")
      .eq("candidate_id", candidate.id)
      .maybeSingle(),
  ]);

  let email: string | null = null;
  if (env.serviceRoleKey) {
    try {
      const admin = createAdminClient();
      const { data } = await admin.auth.admin.getUserById(candidate.user_id);
      email = data.user?.email ?? null;
    } catch {
      email = null;
    }
  }

  const typedDetails = details as CandidateDetails | null;
  const typedPhotos = (photoRows ?? []) as CandidatePhoto[];
  const urlMap = await getSignedPhotoUrls(typedPhotos.map((photo) => photo.storage_path));
  const photos = typedPhotos
    .map((photo) => urlMap.get(photo.storage_path))
    .filter((url): url is string => Boolean(url));

  const banner =
    query.approved === "1"
      ? { tone: "success" as const, text: "Candidature validée et publiée sur le site." }
      : query.rejected === "1"
        ? { tone: "danger" as const, text: "Candidature rejetée. La candidate peut corriger et renvoyer son dossier." }
        : null;

  return (
    <div>
      <Link
        href="/admin/candidatures"
        className="inline-flex items-center gap-2 text-sm text-ink-muted transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Candidatures
      </Link>

      <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Dossier de candidature</p>
          <h1 className="mt-2 font-serif text-4xl">{candidate.display_name}</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Déposé le {formatDateFr(candidate.created_at)}
            {candidate.approved_at ? ` · publiée le ${formatDateFr(candidate.approved_at)}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={candidate.status} />
          {candidate.status === "approved" && (
            <Link href={`/candidates/${candidate.slug}`} className="btn btn-outline btn-sm">
              Voir le profil public
            </Link>
          )}
        </div>
      </header>

      {banner && (
        <div
          className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
            banner.tone === "success"
              ? "border-success/25 bg-success/5 text-success"
              : "border-danger/25 bg-danger/5 text-danger"
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-serif text-2xl">Informations du dossier</h2>
            <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="label">Prénom</dt>
                <dd>{typedDetails?.first_name ?? "—"}</dd>
              </div>
              <div>
                <dt className="label">Nom</dt>
                <dd>{typedDetails?.last_name ?? "—"}</dd>
              </div>
              <div>
                <dt className="label">E-mail</dt>
                <dd className="break-all">{email ?? "—"}</dd>
              </div>
              <div>
                <dt className="label">Téléphone</dt>
                <dd>{typedDetails?.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="label">Date de naissance</dt>
                <dd>
                  {typedDetails?.birth_date ? formatDateFr(typedDetails.birth_date) : "—"}
                  {candidate.age ? ` (${candidate.age} ans)` : ""}
                </dd>
              </div>
              <div>
                <dt className="label">Ville</dt>
                <dd>{candidate.city || "—"}</dd>
              </div>
              <div>
                <dt className="label">Taille</dt>
                <dd>{candidate.height_cm ? `${candidate.height_cm} cm` : "—"}</dd>
              </div>
              <div>
                <dt className="label">Instagram</dt>
                <dd>{typedDetails?.instagram || "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="label">Présentation publique</dt>
                <dd className="leading-relaxed text-ink-soft">{candidate.bio || "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="label">Motivation (privé)</dt>
                <dd className="whitespace-pre-line leading-relaxed text-ink-soft">
                  {typedDetails?.motivation || "—"}
                </dd>
              </div>
              {candidate.rejection_reason && (
                <div className="sm:col-span-2">
                  <dt className="label">Dernier motif de refus</dt>
                  <dd className="leading-relaxed text-danger">{candidate.rejection_reason}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Photos</h2>
              <span className="text-xs text-ink-muted">{photos.length} photo{photos.length > 1 ? "s" : ""}</span>
            </div>
            {photos.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo, index) => (
                  <figure key={photo} className="overflow-hidden rounded-xl border border-sand">
                    <img
                      src={photo}
                      alt={`Photo ${index + 1}`}
                      className="aspect-[3/4] w-full object-cover"
                    />
                  </figure>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-muted">Aucune photo.</p>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-6">
            <h2 className="font-serif text-2xl">Décision</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              La validation rend le profil visible et votable immédiatement.
            </p>

            {candidate.status !== "approved" ? (
              <form action={approveCandidateAction} className="mt-5">
                <input type="hidden" name="candidateId" value={candidate.id} />
                <button type="submit" className="btn btn-primary w-full">
                  Valider et publier
                </button>
              </form>
            ) : (
              <div className="mt-5 rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-sm text-success">
                Profil publié
                {typeof total?.vote_count === "number" && (
                  <span className="ml-2 inline-flex items-center gap-1">
                    <HeartIcon className="h-3.5 w-3.5" />
                    {total.vote_count} votes
                  </span>
                )}
              </div>
            )}

            <form action={rejectCandidateAction} className="mt-5 space-y-3 border-t border-sand pt-5">
              <input type="hidden" name="candidateId" value={candidate.id} />
              <label className="label" htmlFor="reject-reason">
                Motif communiqué à la candidate
              </label>
              <textarea
                id="reject-reason"
                name="reason"
                className="textarea"
                maxLength={500}
                defaultValue={candidate.rejection_reason ?? ""}
                placeholder="Ex. : dossier incomplet, photos non conformes…"
              />
              <button type="submit" className="btn btn-danger w-full">
                {candidate.status === "approved"
                  ? "Retirer la publication"
                  : "Rejeter la candidature"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-sand bg-cream/60 p-5 text-xs leading-relaxed text-ink-soft">
            <p className="font-medium text-ink">Rappel</p>
            <p className="mt-1.5">
              Un rejet ne supprime pas le compte : la candidate retrouve son dossier dans son espace
              personnel, peut le corriger et le renvoyer.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
