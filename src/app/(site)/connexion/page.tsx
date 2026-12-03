import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile, homeForRole } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "./login-form";
import { CrownIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Connexion" };

export default async function ConnexionPage() {
  const [profile, settings] = await Promise.all([getProfile(), getSettings()]);
  if (profile) redirect(homeForRole(profile.role));

  return (
    <div className="container-page py-16 lg:py-24">
      <div className="mx-auto grid max-w-4xl overflow-hidden border border-sand bg-cream shadow-soft lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative hidden flex-col justify-between bg-gold p-10 text-[#0a0806] lg:flex">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-[#0a0806]/40 text-[#0a0806]">
              <CrownIcon className="h-6 w-6" />
            </span>
            <div>
              <p className="font-serif text-xl">{settings.contestName}</p>
              <p className="text-[0.6rem] uppercase tracking-[0.3em] text-[#0a0806]/60">
                {settings.contestEdition}
              </p>
            </div>
          </div>
          <div>
            <p className="font-serif text-3xl leading-snug">
              Un espace pour chaque rôle,
              <br />
              une même exigence.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-[#0a0806]/75">
              <li>— Candidates : suivi du dossier et des photos</li>
              <li>— Jury : notation confidentielle par critères</li>
              <li>— Administration : validation et pilotage des votes</li>
            </ul>
          </div>
          <p className="text-xs text-[#0a0806]/55">
            Accès réservé. Toute tentative d&apos;accès non autorisée est journalisée.
          </p>
        </div>

        <div className="p-8 sm:p-12">
          <p className="eyebrow">Accès privé</p>
          <h1 className="mt-3 font-serif text-3xl">Connexion</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Candidates, membres du jury et administration.
          </p>

          <div className="mt-8">
            <LoginForm />
          </div>

          <div className="mt-8 bg-cream/70 p-4 text-sm leading-relaxed text-ink-soft">
            Pas encore candidate ?{" "}
            <Link
              href="/inscription"
              className="font-medium text-bordeaux underline-offset-4 hover:underline"
            >
              Déposer une candidature
            </Link>
            . Les identifiants du jury et de l&apos;administration sont fournis par
            l&apos;organisation.
          </div>
        </div>
      </div>
    </div>
  );
}
