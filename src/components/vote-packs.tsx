"use client";

import { useState, type FormEvent } from "react";
import { formatGnf, type VotePack } from "@/lib/payments/packs";

export function VotePacks({
  candidateId,
  candidateName,
  packs,
  embedded = false,
}: {
  candidateId: string;
  candidateName: string;
  packs: VotePack[];
  embedded?: boolean;
}) {
  const [selected, setSelected] = useState(packs[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pack = packs.find((item) => item.id === selected) ?? null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pack) return;
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/paiement/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, packId: pack.id, email }),
      });
      const data = await response.json();
      if (!response.ok || !data.paymentUrl) {
        setError(data.error ?? "Le paiement n'a pas pu être lancé. Réessayez.");
        setPending(false);
        return;
      }
      window.location.assign(data.paymentUrl);
    } catch {
      setError("Connexion impossible. Veuillez réessayer.");
      setPending(false);
    }
  }

  return (
    <div className={embedded ? "" : "card p-6"}>
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold">
        Votes supplémentaires
      </p>
      <p className="mt-1 font-serif text-xl leading-tight">
        Multipliez votre soutien à {candidateName}
      </p>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="grid gap-2 sm:grid-cols-3">
          {packs.map((item) => {
            const active = item.id === selected;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setSelected(item.id)}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-3 text-left transition ${
                  active
                    ? "border-bordeaux bg-bordeaux/5 ring-1 ring-bordeaux/30"
                    : "border-sand bg-cream hover:border-gold/50"
                }`}
              >
                <span className="block font-serif text-lg leading-none">{item.label}</span>
                <span className="mt-1 block text-sm font-medium">{formatGnf(item.amount)}</span>
                <span className="mt-0.5 block text-[0.68rem] text-ink-muted">{item.note}</span>
              </button>
            );
          })}
        </div>

        <div>
          <label className="label" htmlFor="pack-email">
            Votre adresse e-mail
          </label>
          <input
            id="pack-email"
            type="email"
            required
            autoComplete="email"
            className="input"
            placeholder="prenom@exemple.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button type="submit" className="btn btn-primary w-full" disabled={pending || !pack}>
          {pending
            ? "Redirection vers le paiement…"
            : pack
              ? `Payer ${formatGnf(pack.amount)}`
              : "Choisir une offre"}
        </button>

        <p className="text-center text-xs leading-relaxed text-ink-muted">
          Paiement sécurisé par CinetPay : Orange Money, MTN MoMo et cartes bancaires selon votre
          pays. Les votes sont ajoutés dès confirmation du paiement. Le like gratuit (1 par
          personne) reste disponible.
        </p>
      </form>
    </div>
  );
}
