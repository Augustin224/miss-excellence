import type { Metadata } from "next";
import Link from "next/link";
import { requireRole, getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSignedPhotoUrls } from "@/lib/photos";
import { getSettings } from "@/lib/settings";
import { getLikeCount, getPaidVoteCount } from "@/lib/likes";
import { formatDateFr } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { HeartIcon } from "@/components/icons";
import {
  addPhotoAction,
  deletePhotoAction,
  resubmitCandidateAction,
  updateCandidateAction,
} from "./actions";
import type { CandidateDetails, CandidatePhoto } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Ma candidature" };

const errorMessages: Record<string, string> = {
  candidature_introuvable: "Aucune candidature n'est liée à votre compte. Contactez l'organisation.",
  donnees_invalides: "Certaines informations sont invalides. Vérifiez le formulaire.",
  bio_invalide: "La présentation doit contenir entre 40 et 1200 caractères.",
  majeure: "La candidature est réservée aux personnes majeures.",
  enregistrement: "L'enregistrement a échoué. Vérifiez vos informations puis réessayez.",
  lecture_seule:
    "Votre profil est publié : les photos ne peuvent plus être modifiées. Contactez l'organisation.",
  photo: "Photo introuvable.",
  photo_format: "Formats acceptés : JPEG, PNG ou WebP.",
  photo_taille: "La photo doit peser moins de 5 Mo.",
  photo_max: "Vous avez atteint la limite de 6 photos.",
  upload: "Le téléversement de la photo a échoué.",
  renvoi: "Le renvoi de la candidature a échoué.",
};

const statusContent: Record<
  string,
  { title: string; text: string; panel: string }
> = {
  submitted: {
    title: "Dossier en cours d'examen",
    text: "Votre candidature a bien été transmise. Le comité l'examine : vous serez informée dès qu'une décision sera prise. D'ici là, vous pouvez compléter vos informations et vos photos.",
    panel: "border-warning/25 bg-warning/5",
  },
  approved: {
    title: "Votre profil est publié",
    text: "Félicitations, votre candidature a été retenue. Votre profil est visible sur le site et peut recevoir les votes du public pendant la période officielle. Vous pouvez encore mettre à jour vos informations à tout moment ; seules les photos restent verrouillées.",
    panel: "border-success/25 bg-success/5",
  },
  rejected: {
    title: "Candidature non retenue",
    text: "Le comité n'a pas retenu votre dossier en l'état. Vous pouvez le corriger puis le renvoyer pour un nouvel examen.",
    panel: "border-danger/25 bg-danger/5",
  },
  draft: {
    title: "Dossier en brouillon",
    text: "Complétez votre dossier puis envoyez-le au comité pour examen.",
    panel: "border-sand bg-cream/60",
  },
};

export default async function MonEspacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [profile, params, settings, user] = await Promise.all([
    requireRole("candidate"),
    searchParams,
    getSettings(),
    getCurrentUser(),
  ]);

  const supabase = await createClient();
  const { data: candidate } = await supabase
    .from("candidates")
    .select(
      "id, slug, display_name, city, age, bio, height_cm, status, rejection_reason, created_at, approved_at",
    )
    .eq("user_id", profile.id)
    .maybeSingle();

  const banner =
    params.error && typeof params.error === "string"
      ? { tone: "error" as const, text: errorMessages[params.error] ?? "Une erreur est survenue." }
      : params.bienvenue === "1"
        ? { tone: "success" as const, text: "Votre candidature a bien été transmise au comité." }
        : params.envoye === "1"
          ? { tone: "success" as const, text: "Votre candidature a été renvoyée pour examen." }
          : params.saved === "1"
            ? { tone: "success" as const, text: "Vos modifications ont été enregistrées." }
            : null;

  if (!candidate) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-xl border border-sand bg-cream p-8 text-center">
          <p className="font-serif text-2xl">Aucune candidature liée</p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Votre compte n&apos;est associé à aucune candidature. Si vous venez de vous inscrire,
            contactez l&apos;organisation. Sinon, vous pouvez déposer une candidature depuis la page
            dédiée.
          </p>
          <Link href="/inscription" className="btn btn-primary mt-6">
            Déposer une candidature
          </Link>
        </div>
      </div>
    );
  }

  const [{ data: details }, { data: photoRows }, likeCount, paidVotes] = await Promise.all([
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
    getLikeCount(candidate.id),
    getPaidVoteCount(candidate.id),
  ]);

  const typedDetails = details as CandidateDetails | null;
  const typedPhotos = (photoRows ?? []) as CandidatePhoto[];
  const urlMap = await getSignedPhotoUrls(typedPhotos.map((photo) => photo.storage_path));
  const photos = typedPhotos
    .map((photo) => ({ id: photo.id, url: urlMap.get(photo.storage_path) }))
    .filter((photo): photo is { id: string; url: string } => Boolean(photo.url));

  const status = statusContent[candidate.status];
  const isApproved = candidate.status === "approved";
  const maxBirthDate = new Date(new Date().setFullYear(new Date().getFullYear() - 18))
    .toISOString()
    .slice(0, 10);

  return (
    <div className="container-page py-12 lg:py-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Espace candidate</p>
          <h1 className="mt-2 font-serif text-4xl">
            Bonjour {typedDetails?.first_name || profile.full_name || "à vous"}
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Candidature déposée le {formatDateFr(candidate.created_at)} · {settings.contestEdition}
          </p>
        </div>
        <StatusBadge status={candidate.status} />
      </header>

      {banner && (
        <div
          className={`mt-6 border px-4 py-3 text-sm ${
            banner.tone === "success"
              ? "border-success/25 bg-success/5 text-success"
              : "border-danger/25 bg-danger/5 text-danger"
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_0.9fr]">
        <div className="space-y-8">
          <section className={`border p-6 ${status.panel}`}>
            <h2 className="font-serif text-2xl">{status.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{status.text}</p>

            {candidate.status === "approved" && (
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link href={`/candidates/${candidate.slug}`} className="btn btn-primary btn-sm">
                  Voir mon profil public
                </Link>
                {settings.showVoteCounts && (
                  <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
                    <HeartIcon className="h-4 w-4 text-bordeaux" filled />
                    <strong className="font-serif text-xl text-ink">{likeCount}</strong>
                    {likeCount > 1 ? "likes" : "like"}
                    {paidVotes > 0 && (
                      <span className="text-xs text-ink-muted">
                        + {paidVotes} {paidVotes > 1 ? "votes payants" : "vote payant"}
                      </span>
                    )}
                  </span>
                )}
              </div>
            )}

            {candidate.status === "rejected" && (
              <div className="mt-5 space-y-4">
                {candidate.rejection_reason && (
                  <div className="border border-danger/20 bg-cream px-4 py-3 text-sm text-ink-soft">
                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-danger">
                      Motif communiqué
                    </p>
                    <p className="mt-1">{candidate.rejection_reason}</p>
                  </div>
                )}
                <form action={resubmitCandidateAction}>
                  <button className="btn btn-primary btn-sm" type="submit">
                    Renvoyer ma candidature après corrections
                  </button>
                </form>
              </div>
            )}
          </section>

          <section className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl">Mon dossier</h2>
              <span className="text-xs text-ink-muted">
                {isApproved ? "Informations modifiables · photos verrouillées" : "Modifiable à tout moment"}
              </span>
            </div>

            <form action={updateCandidateAction} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="edit-first-name">
                    Prénom
                  </label>
                  <input
                    id="edit-first-name"
                    name="first_name"
                    required
                    maxLength={80}
                    defaultValue={typedDetails?.first_name ?? ""}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="edit-last-name">
                    Nom
                  </label>
                  <input
                    id="edit-last-name"
                    name="last_name"
                    required
                    maxLength={80}
                    defaultValue={typedDetails?.last_name ?? ""}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="edit-display-name">
                    Nom affiché
                  </label>
                  <input
                    id="edit-display-name"
                    name="display_name"
                    required
                    minLength={2}
                    maxLength={60}
                    defaultValue={candidate.display_name}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="edit-city">
                    Ville
                  </label>
                  <input
                    id="edit-city"
                    name="city"
                    required
                    maxLength={80}
                    defaultValue={candidate.city}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="edit-height">
                    Taille en cm
                  </label>
                  <input
                    id="edit-height"
                    name="height_cm"
                    type="number"
                    min={120}
                    max={220}
                    defaultValue={candidate.height_cm ?? ""}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="edit-phone">
                    Téléphone
                  </label>
                  <input
                    id="edit-phone"
                    name="phone"
                    type="tel"
                    required
                    maxLength={30}
                    defaultValue={typedDetails?.phone ?? ""}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="edit-birth-date">
                    Date de naissance
                  </label>
                  <input
                    id="edit-birth-date"
                    name="birth_date"
                    type="date"
                    required
                    max={maxBirthDate}
                    defaultValue={typedDetails?.birth_date ?? ""}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="edit-instagram">
                    Instagram <span className="font-normal normal-case text-ink-muted">(optionnel)</span>
                  </label>
                  <input
                    id="edit-instagram"
                    name="instagram"
                    maxLength={80}
                    defaultValue={typedDetails?.instagram ?? ""}
                    className="input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="edit-bio">
                    Présentation publique
                  </label>
                  <textarea
                    id="edit-bio"
                    name="bio"
                    required
                    minLength={40}
                    maxLength={1200}
                    defaultValue={candidate.bio}
                    className="textarea"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="edit-motivation">
                    Motivation pour le comité{" "}
                    <span className="font-normal normal-case text-ink-muted">(privé, optionnel)</span>
                  </label>
                  <textarea
                    id="edit-motivation"
                    name="motivation"
                    maxLength={2000}
                    defaultValue={typedDetails?.motivation ?? ""}
                    className="textarea"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button className="btn btn-primary" type="submit">
                  Enregistrer mes informations
                </button>
                {isApproved && (
                  <p className="text-xs text-ink-muted">
                    Les photos restent verrouillées après publication.
                  </p>
                )}
              </div>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Mes photos</h2>
              <span className="text-xs text-ink-muted">{photos.length}/6</span>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              La première photo sert de portrait principal.
            </p>

            {photos.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {photos.map((photo, index) => (
                  <div key={photo.id} className="relative overflow-hidden border border-sand">
                    <img
                      src={photo.url}
                      alt={`Photo ${index + 1}`}
                      className="aspect-[3/4] w-full object-cover"
                    />
                    {index === 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[0.55rem] uppercase tracking-wider text-white">
                        Principale
                      </span>
                    )}
                    {!isApproved && (
                      <form action={deletePhotoAction} className="absolute right-2 top-2">
                        <input type="hidden" name="photoId" value={photo.id} />
                        <button
                          type="submit"
                          className="grid h-7 w-7 place-items-center rounded-full bg-white/95 text-sm text-[#8c2f2f] shadow"
                          aria-label="Supprimer cette photo"
                        >
                          ×
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 bg-cream/70 px-4 py-3 text-sm text-ink-soft">
                Aucune photo disponible pour le moment.
              </p>
            )}

            {!isApproved && photos.length < 6 && (
              <form action={addPhotoAction} className="mt-4 space-y-3">
                <label className="label" htmlFor="new-photo">
                  Ajouter une photo
                </label>
                <input
                  id="new-photo"
                  name="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  className="block w-full text-xs text-ink-soft file:mr-3 file:rounded-full file:border-0 file:bg-cream file:px-4 file:py-2 file:text-xs file:font-medium file:text-ink hover:file:bg-sand"
                />
                <button className="btn btn-outline btn-sm w-full" type="submit">
                  Téléverser
                </button>
              </form>
            )}
          </section>

          <section className="border border-sand bg-cream p-6 text-sm">
            <h2 className="font-serif text-xl">Mon compte</h2>
            <dl className="mt-4 space-y-3">
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  E-mail
                </dt>
                <dd className="mt-0.5 break-all">{user?.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  Statut
                </dt>
                <dd className="mt-1">
                  <StatusBadge status={candidate.status} />
                </dd>
              </div>
              {candidate.approved_at && (
                <div>
                  <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    Publiée le
                  </dt>
                  <dd className="mt-0.5">{formatDateFr(candidate.approved_at)}</dd>
                </div>
              )}
            </dl>
            <p className="mt-5 border-t border-sand pt-4 text-xs leading-relaxed text-ink-muted">
              Téléphone et date de naissance ne sont visibles que du comité d&apos;organisation.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
