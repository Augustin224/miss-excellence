import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile, homeForRole } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { InscriptionForm } from "./inscription-form";

export const metadata: Metadata = { title: "Déposer ma candidature" };

export default async function InscriptionPage() {
  const [profile, settings] = await Promise.all([getProfile(), getSettings()]);
  if (profile) redirect(homeForRole(profile.role));

  return (
    <div className="container-page py-14 lg:py-20">
      <header className="max-w-2xl">
        <p className="eyebrow">Candidatures {settings.contestEdition}</p>
        <h1 className="mt-3 section-title">Déposer ma candidature</h1>
        <p className="mt-4 text-ink-soft">
          Remplissez votre dossier en toute confidentialité. Chaque candidature est examinée par le
          comité d&apos;organisation : votre profil ne sera publié qu&apos;après validation.
        </p>
      </header>

      {!settings.inscriptionsOpen ? (
        <div className="mt-10 max-w-2xl border border-sand bg-cream p-8">
          <p className="font-serif text-2xl">Les inscriptions sont closes</p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            La période de candidature pour {settings.contestEdition} est terminée. Merci de votre
            intérêt — vous pouvez suivre le concours et soutenir les candidates publiées.
          </p>
          <Link href="/candidates" className="btn btn-outline mt-6">
            Voir les candidates
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_0.9fr] lg:items-start">
          <InscriptionForm />
          <aside className="space-y-6 lg:sticky lg:top-28">
            <div className="card p-6">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold">
                Ce qui vous attend
              </p>
              <ol className="mt-4 space-y-4 text-sm text-ink-soft">
                <li className="flex gap-3">
                  <span className="font-serif text-xl text-gold">01</span>
                  <span>Votre dossier est transmis au comité, jamais publié automatiquement.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-serif text-xl text-gold">02</span>
                  <span>Après validation, votre profil et vos photos sont publiés sur le site.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-serif text-xl text-gold">03</span>
                  <span>Le public vote pour ses favorites pendant la période officielle.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-serif text-xl text-gold">04</span>
                  <span>Un jury indépendant évalue chaque candidate sur des critères pondérés.</span>
                </li>
              </ol>
            </div>
            <div className="border border-sand bg-cream/70 p-6 text-sm leading-relaxed text-ink-soft">
              <p className="font-medium text-ink">Vos données restent privées.</p>
              <p className="mt-2">
                Téléphone, date de naissance et adresse ne sont visibles que du comité. Les photos
                ne deviennent publiques qu&apos;après validation.{" "}
                <Link href="/reglement" className="text-bordeaux underline-offset-4 hover:underline">
                  Lire le règlement
                </Link>
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
