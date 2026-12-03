"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";
import { CrownIcon } from "@/components/icons";

const links = [
  { href: "/admin", label: "Vue d'ensemble", exact: true },
  { href: "/admin/candidatures", label: "Candidatures" },
  { href: "/admin/transactions", label: "Transactions" },
  { href: "/admin/criteres", label: "Critères du jury" },
  { href: "/admin/jury", label: "Membres du jury" },
  { href: "/admin/resultats", label: "Résultats" },
];

export function AdminShell({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="admin-shell">
      <div className="mx-auto flex max-w-[92rem] flex-col lg:flex-row">
        <aside className="flex flex-col border-b border-white/10 bg-night text-ink lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-3 px-6 py-6">
            <span className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-gold-light">
              <CrownIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-serif text-lg leading-none">Administration</p>
              <p className="mt-1 text-[0.6rem] uppercase tracking-[0.24em] text-white/45">
                {name || "Comité"}
              </p>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto px-4 pb-4 lg:mt-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {links.map((link) => {
              const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm transition ${
                    active
                      ? "bg-white/10 font-medium text-gold-light"
                      : "text-white/65 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto hidden border-t border-white/10 p-4 lg:block">
            <Link
              href="/"
              className="block rounded-lg px-4 py-2.5 text-sm text-white/65 transition hover:bg-white/5 hover:text-white"
            >
              Voir le site public
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="mt-1 w-full rounded-lg px-4 py-2.5 text-left text-sm text-white/65 transition hover:bg-white/5 hover:text-white"
              >
                Déconnexion
              </button>
            </form>
          </div>

          <div className="flex gap-3 border-t border-white/10 px-4 py-3 text-xs text-white/55 lg:hidden">
            <Link href="/" className="hover:text-white">
              Site public
            </Link>
            <span className="text-white/20">·</span>
            <form action={logout}>
              <button type="submit" className="hover:text-white">
                Déconnexion
              </button>
            </form>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">{children}</main>
      </div>
    </div>
  );
}
