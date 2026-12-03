import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { CrownIcon } from "@/components/icons";

export async function SiteFooter() {
  const settings = await getSettings();

  return (
    <footer className="mt-24 border-t border-white/5 bg-night/80 text-ink backdrop-blur-xl">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/40 text-gold-light">
              <CrownIcon className="h-6 w-6" />
            </span>
            <div>
              <p className="font-serif text-2xl">{settings.contestName}</p>
              <p className="text-[0.62rem] uppercase tracking-[0.3em] text-white/50">
                {settings.contestEdition} · Accra, Ghana
              </p>
            </div>
          </div>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/60">
            Concours culturel et artistique de l&apos;Association des Étudiants Guinéens au Ghana :
            candidatures validées par le comité, votes du public vérifiés et évaluation indépendante
            du jury.
          </p>
        </div>

        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold-light">
            Navigation
          </p>
          <ul className="mt-5 space-y-3 text-sm text-white/65">
            <li>
              <Link className="transition hover:text-white" href="/candidates">
                Les candidates
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-white" href="/classement">
                Classement du public
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-white" href="/evenement">
                L&apos;événement
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-white" href="/reglement">
                Règlement du concours
              </Link>
            </li>
            <li>
              <Link className="transition hover:text-white" href="/connexion">
                Espaces candidate, jury & administration
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold-light">
            Partenaires
          </p>
          <p className="mt-5 text-sm leading-relaxed text-white/60">
            Associez votre marque à une soirée de prestige et soutenez la jeunesse guinéenne au
            Ghana.
          </p>
          <Link className="btn btn-gold btn-sm mt-5" href="/partenaires">
            Devenir partenaire
          </Link>
        </div>

        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold-light">
            Contact AEGG
          </p>
          <ul className="mt-5 space-y-3 text-sm text-white/65">
            <li>
              <a className="transition hover:text-white" href="mailto:aegg2024@gmail.com">
                aegg2024@gmail.com
              </a>
            </li>
            <li>
              <a
                className="transition hover:text-white"
                href="https://wa.me/224627088168"
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp : +224 627 08 81 68
              </a>
            </li>
            <li>
              <a className="transition hover:text-white" href="tel:+2330531691086">
                +233 053 16 91 086
              </a>
            </li>
            <li className="leading-relaxed">
              Alajo, Kotei Robertson St
              <br />
              Accra — Ghana
            </li>
            <li>Association des Étudiants Guinéens au Ghana</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.contestName} — AEGG. Tous droits réservés.
          </p>
          <p>Vos données personnelles ne sont visibles que du comité d&apos;organisation.</p>
        </div>
      </div>
    </footer>
  );
}
