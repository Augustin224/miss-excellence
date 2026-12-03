"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";

const MAX_PHOTOS = 5;
const MAX_RAW_SIZE = 20 * 1024 * 1024;
const MAX_FILE_SIZE = 600 * 1024;
const MAX_TOTAL_SIZE = 4 * 1024 * 1024;
const MAX_DIMENSION = 1600;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];

type Photo = { file: File; url: string };

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    image.src = url;
  });
}

async function compressPhoto(file: File): Promise<File | null> {
  try {
    let source: ImageBitmap | HTMLImageElement;
    try {
      source = await createImageBitmap(file);
    } catch {
      source = await loadImage(file);
    }

    const width = source.width;
    const height = source.height;
    if (!width || !height) return null;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    const alreadySupported =
      file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp";

    if (scale === 1 && file.size <= MAX_FILE_SIZE && alreadySupported) {
      if ("close" in source) source.close();
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      if ("close" in source) source.close();
      return null;
    }
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    if ("close" in source) source.close();

    let blob: Blob | null = null;
    let quality = 0.85;
    while (quality >= 0.4) {
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (blob && blob.size <= MAX_FILE_SIZE) break;
      quality -= 0.1;
    }
    if (!blob) return null;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, {
      type: "image/jpeg",
    });
  } catch {
    return null;
  }
}

export function InscriptionForm() {
  const router = useRouter();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  const maxBirthDate = new Date(
    new Date().setFullYear(new Date().getFullYear() - 18),
  )
    .toISOString()
    .slice(0, 10);

  async function handlePhotos(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    const slots = MAX_PHOTOS - photos.length;
    if (slots <= 0) {
      setError(`Vous pouvez ajouter ${MAX_PHOTOS} photos au maximum.`);
      return;
    }

    const next: Photo[] = [];
    const problems: string[] = [];

    for (const file of selected) {
      if (next.length >= slots) {
        problems.push(`Vous pouvez ajouter ${MAX_PHOTOS} photos au maximum.`);
        break;
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        problems.push(
          `“${file.name}” n'est pas une image reconnue. Choisissez une photo JPEG, PNG, WebP ou iPhone (HEIC).`,
        );
        continue;
      }
      if (file.size > MAX_RAW_SIZE) {
        problems.push(`“${file.name}” dépasse 20 Mo.`);
        continue;
      }
      const prepared = await compressPhoto(file);
      if (!prepared) {
        problems.push(`“${file.name}” n'a pas pu être lue. Essayez une autre photo.`);
        continue;
      }
      if (prepared.size > MAX_FILE_SIZE) {
        problems.push(`“${file.name}” reste trop lourde après compression.`);
        continue;
      }
      next.push({ file: prepared, url: URL.createObjectURL(prepared) });
    }

    setError(problems[0] ?? null);
    if (next.length > 0) {
      setPhotos((current) => [...current, ...next]);
    }
  }

  function removePhoto(url: string) {
    setPhotos((current) =>
      current.filter((photo) => {
        if (photo.url === url) {
          URL.revokeObjectURL(url);
          return false;
        }
        return true;
      }),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const photoProblem = error;
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    if (formData.get("password") !== formData.get("password_confirm")) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (photos.length === 0) {
      setError(photoProblem ?? "Ajoutez au moins une photo.");
      return;
    }
    const totalSize = photos.reduce((sum, photo) => sum + photo.file.size, 0);
    if (totalSize > MAX_TOTAL_SIZE) {
      setError(
        "Vos photos sont trop lourdes pour un seul envoi. Retirez une photo puis réessayez.",
      );
      return;
    }

    setPending(true);
    try {
      formData.delete("password_confirm");
      photos.forEach((photo) => formData.append("photos", photo.file));

      const response = await fetch("/api/inscription", { method: "POST", body: formData });
      const text = await response.text();
      let data: { error?: string } = {};
      try {
        data = JSON.parse(text) as { error?: string };
      } catch {
        data = {};
      }

      if (!response.ok) {
        setError(
          data.error ??
            (response.status === 413
              ? "Photos trop volumineuses. Choisissez des images de moins de 5 Mo."
              : `L'envoi a échoué (erreur ${response.status}). Veuillez réessayer.`),
        );
        return;
      }

      if (isSupabaseConfigured) {
        const supabase = createClient();
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: String(formData.get("email") ?? ""),
          password: String(formData.get("password") ?? ""),
        });
        if (signInError) {
          router.push("/connexion");
          return;
        }
      }

      router.push("/mon-espace?bienvenue=1");
      router.refresh();
    } catch {
      setError("Envoi interrompu. Vérifiez votre connexion internet puis réessayez.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-8 p-6 sm:p-8">
      {error && (
        <p
          ref={errorRef}
          role="alert"
          className="border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <section className="space-y-4">
        <div>
          <p className="eyebrow">01 — Compte</p>
          <h2 className="mt-2 font-serif text-2xl">Vos identifiants</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="reg-email">
              Adresse e-mail
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="input"
              placeholder="vous@exemple.com"
            />
          </div>
          <div>
            <label className="label" htmlFor="reg-password">
              Mot de passe
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="input"
              placeholder="8 caractères minimum"
            />
          </div>
          <div>
            <label className="label" htmlFor="reg-password-confirm">
              Confirmer le mot de passe
            </label>
            <input
              id="reg-password-confirm"
              name="password_confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="input"
              placeholder="••••••••"
            />
          </div>
        </div>
      </section>

      <div className="rule" />

      <section className="space-y-4">
        <div>
          <p className="eyebrow">02 — Identité</p>
          <h2 className="mt-2 font-serif text-2xl">Vos informations</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="reg-first-name">
              Prénom
            </label>
            <input
              id="reg-first-name"
              name="first_name"
              required
              maxLength={80}
              className="input"
              autoComplete="given-name"
            />
          </div>
          <div>
            <label className="label" htmlFor="reg-last-name">
              Nom
            </label>
            <input
              id="reg-last-name"
              name="last_name"
              required
              maxLength={80}
              className="input"
              autoComplete="family-name"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="reg-display-name">
              Nom affiché sur le site
            </label>
            <input
              id="reg-display-name"
              name="display_name"
              required
              minLength={2}
              maxLength={60}
              className="input"
              placeholder="Ex. : Sarah B."
            />
          </div>
          <div>
            <label className="label" htmlFor="reg-city">
              Ville
            </label>
            <input id="reg-city" name="city" required maxLength={80} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="reg-phone">
              Téléphone
            </label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              required
              maxLength={30}
              className="input"
              placeholder="+212 6 00 00 00 00"
            />
          </div>
          <div>
            <label className="label" htmlFor="reg-birth-date">
              Date de naissance
            </label>
            <input
              id="reg-birth-date"
              name="birth_date"
              type="date"
              required
              max={maxBirthDate}
              className="input"
            />
            <p className="mt-1 text-xs text-ink-muted">Candidature réservée aux personnes majeures.</p>
          </div>
          <div>
            <label className="label" htmlFor="reg-height">
              Taille en cm <span className="font-normal normal-case text-ink-muted">(optionnel)</span>
            </label>
            <input
              id="reg-height"
              name="height_cm"
              type="number"
              min={120}
              max={220}
              className="input"
              placeholder="170"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="reg-instagram">
              Instagram <span className="font-normal normal-case text-ink-muted">(optionnel)</span>
            </label>
            <input
              id="reg-instagram"
              name="instagram"
              maxLength={80}
              className="input"
              placeholder="@votre_compte"
            />
          </div>
        </div>
      </section>

      <div className="rule" />

      <section className="space-y-4">
        <div>
          <p className="eyebrow">03 — Présentation</p>
          <h2 className="mt-2 font-serif text-2xl">Votre parcours</h2>
        </div>
        <div>
          <label className="label" htmlFor="reg-bio">
            Présentation publique <span className="font-normal normal-case text-ink-muted">(40 à 1200 caractères, visible après validation)</span>
          </label>
          <textarea
            id="reg-bio"
            name="bio"
            required
            minLength={40}
            maxLength={1200}
            className="textarea"
            placeholder="Présentez votre personnalité, votre parcours et ce que vous souhaitez porter comme valeurs…"
          />
        </div>
        <div>
          <label className="label" htmlFor="reg-motivation">
            Motivation pour le comité <span className="font-normal normal-case text-ink-muted">(privé, optionnel)</span>
          </label>
          <textarea
            id="reg-motivation"
            name="motivation"
            maxLength={2000}
            className="textarea"
            placeholder="Pourquoi souhaitez-vous participer ? Un message pour le comité…"
          />
        </div>
      </section>

      <div className="rule" />

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">04 — Photos</p>
            <h2 className="mt-2 font-serif text-2xl">Votre galerie</h2>
          </div>
          <span className="text-xs text-ink-muted">{photos.length}/{MAX_PHOTOS}</span>
        </div>

        <label
          htmlFor="reg-photos"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-gold/50 bg-cream/50 px-6 py-10 text-center transition hover:bg-cream"
        >
          <span className="font-serif text-2xl text-gold">＋</span>
          <span className="text-sm font-medium">Ajouter des photos</span>
          <span className="text-xs text-ink-muted">
            Photos iPhone acceptées · compression automatique · {MAX_PHOTOS} photos maximum
          </span>
          <input
            id="reg-photos"
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={handlePhotos}
            disabled={photos.length >= MAX_PHOTOS}
          />
        </label>

        {photos.length > 0 && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {photos.map((photo, index) => (
              <div key={photo.url} className="group relative overflow-hidden border border-sand">
                <img src={photo.url} alt={`Photo ${index + 1}`} className="aspect-[3/4] w-full object-cover" />
                {index === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[0.6rem] uppercase tracking-wider text-white">
                    Principale
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(photo.url)}
                  className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-xs text-[#0a0806] shadow"
                  aria-label="Retirer cette photo"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="rule" />

      <section className="space-y-4">
        <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
          <input type="checkbox" name="consent" value="true" required className="mt-1 h-4 w-4 accent-bordeaux" />
          <span>
            J&apos;accepte le{" "}
            <Link href="/reglement" target="_blank" className="text-bordeaux underline-offset-4 hover:underline">
              règlement du concours
            </Link>{" "}
            et la publication de mon profil et de mes photos en cas de sélection par le comité.
            J&apos;atteste être majeure.
          </span>
        </label>

        <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={pending}>
          {pending ? "Envoi de la candidature…" : "Envoyer ma candidature"}
        </button>
        {error && (
          <p className="border border-danger/20 bg-danger/8 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <p className="text-xs text-ink-muted">
          Votre dossier sera examiné par le comité. Aucune publication automatique.
        </p>
      </section>
    </form>
  );
}
