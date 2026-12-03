import Link from "next/link";
import { getProfile, homeForRole } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { logout } from "@/app/actions";
import { CrownIcon } from "@/components/icons";
import { MobileMenu } from "@/components/mobile-menu";

export async function SiteHeader() {
  const [profile, settings] = await Promise.all([getProfile(), getSettings()]);

  const spaceLabel =
    profile?.role === "admin"
      ? "Administration"
      : profile?.role === "jury"
        ? "Espace jury"
        : "Ma candidature";

  return (
    <header className="sticky top-0 z-40 border-b border-sand/60 bg-ivory/65 backdrop-blur-xl">
      <div className="hidden border-b border-sand/60 sm:block">
        <div className="container-page flex h-8 items-center justify-between text-[0.6rem] uppercase tracking-[0.2em] text-ink-muted">
          <span>
            {settings.contestEdition} · GNAT HALL — Accra
          </span>
          <span className="hidden md:inline">Candidatures annoncées le 10 décembre 2026</span>
        </div>
      </div>
      <div className="container-page flex h-20 items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-3 whitespace-nowrap">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/40 bg-cream text-bordeaux">
            <CrownIcon className="h-6 w-6" />
          </span>
          <span className="leading-tight">
            <span className="block font-serif text-xl tracking-wide">{settings.contestName}</span>
            <span className="block text-[0.62rem] uppercase tracking-[0.3em] text-ink-muted">
              {settings.contestEdition}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-[0.72rem] font-medium uppercase tracking-[0.14em] text-ink-soft xl:flex">
          <Link className="nav-link transition hover:text-ink" href="/candidates">
            Candidates
          </Link>
          <Link className="nav-link transition hover:text-ink" href="/classement">
            Classement
          </Link>
          <Link className="nav-link transition hover:text-ink" href="/evenement">
            L&apos;événement
          </Link>
          <Link className="nav-link transition hover:text-ink" href="/partenaires">
            Partenaires
          </Link>
          <Link className="nav-link transition hover:text-ink" href="/reglement">
            Règlement
          </Link>
        </nav>

        <div className="hidden items-center gap-4 xl:flex">
          {profile ? (
            <>
              <Link
                href={homeForRole(profile.role)}
                className="text-sm text-ink-soft transition hover:text-ink"
              >
                {spaceLabel}
              </Link>
              <form action={logout}>
                <button className="btn btn-outline btn-sm" type="submit">
                  Déconnexion
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/connexion" className="text-sm text-ink-soft transition hover:text-ink">
                Connexion
              </Link>
              <Link href="/inscription" className="btn btn-primary btn-sm">
                Candidater
              </Link>
            </>
          )}
        </div>

        <MobileMenu
          loggedIn={!!profile}
          spaceLabel={spaceLabel}
          spaceHref={profile ? homeForRole(profile.role) : "/connexion"}
        />
      </div>
    </header>
  );
}
