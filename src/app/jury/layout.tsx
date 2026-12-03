import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { logout } from "@/app/actions";
import { CrownIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function JuryLayout({ children }: { children: React.ReactNode }) {
  const [profile, settings] = await Promise.all([requireRole("jury"), getSettings()]);

  return (
    <div className="min-h-screen bg-ivory">
      <header className="sticky top-0 z-30 border-b border-sand bg-ivory/85 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link href="/jury" className="flex items-center gap-2.5">
            <CrownIcon className="h-5 w-5 text-bordeaux" />
            <span className="font-serif text-lg leading-none">{settings.contestName}</span>
            <span className="badge border border-gold/30 bg-gold/10 text-gold">Jury</span>
          </Link>
          <div className="flex items-center gap-4 text-sm text-ink-soft">
            <span className="hidden sm:inline">{profile.full_name}</span>
            <Link href="/" className="hidden transition hover:text-ink sm:inline">
              Site public
            </Link>
            <form action={logout}>
              <button className="btn btn-outline btn-sm" type="submit">
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="container-page py-10">{children}</main>
    </div>
  );
}
