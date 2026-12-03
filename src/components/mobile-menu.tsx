"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { logout } from "@/app/actions";
import { CloseIcon, MenuIcon } from "@/components/icons";

const links = [
  { href: "/candidates", label: "Candidates" },
  { href: "/classement", label: "Classement" },
  { href: "/evenement", label: "L'événement" },
  { href: "/partenaires", label: "Partenaires" },
  { href: "/reglement", label: "Règlement" },
];

type MobileMenuProps = {
  loggedIn: boolean;
  spaceLabel: string;
  spaceHref: string;
};

export function MobileMenu({ loggedIn, spaceLabel, spaceHref }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        className={`grid h-11 w-11 place-items-center rounded-full border transition ${
          open
            ? "border-gold/60 bg-gold/15 text-gold"
            : "border-sand bg-cream text-ink"
        }`}
      >
        {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
      </button>

      {mounted &&
        createPortal(
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className={`fixed inset-0 z-30 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
              open ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          />,
          document.body,
        )}

      <nav
        id="mobile-menu"
        inert={open ? undefined : true}
        className={`absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[min(20rem,calc(100vw-2rem))] origin-top-right border border-sand bg-[#0d0905]/95 p-4 shadow-soft backdrop-blur-xl transition duration-300 ease-out ${
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-2 scale-[0.98] opacity-0"
        }`}
      >
        <div className="flex flex-col">
          {links.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              style={{
                transitionDelay: open ? `${70 + index * 40}ms` : "0ms",
              }}
              className={`px-3 py-2.5 text-sm text-ink-soft transition-all duration-300 hover:bg-white/5 hover:text-ink ${
                open ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="my-2 h-px bg-sand" />

        <div
          style={{ transitionDelay: open ? "280ms" : "0ms" }}
          className={`flex flex-col gap-1 transition-all duration-300 ${
            open ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
          }`}
        >
          {loggedIn ? (
            <>
              <Link
                href={spaceHref}
                onClick={() => setOpen(false)}
                className="px-3 py-2.5 text-sm font-medium text-gold hover:bg-white/5"
              >
                {spaceLabel}
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="w-full px-3 py-2.5 text-left text-sm text-ink-soft hover:bg-white/5"
                >
                  Déconnexion
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/connexion"
                onClick={() => setOpen(false)}
                className="px-3 py-2.5 text-sm text-ink-soft hover:bg-white/5"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                onClick={() => setOpen(false)}
                className="btn btn-primary btn-sm mt-1"
              >
                Candidater
              </Link>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
