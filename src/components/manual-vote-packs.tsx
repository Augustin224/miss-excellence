"use client";

import { useState, type FormEvent } from "react";
import {
  MANUAL_OPERATORS,
  manualPayment,
  manualChannel,
  type ManualOperator,
} from "@/lib/payments/manual";
import { formatGnf, type VotePack } from "@/lib/payments/packs";
import { HeartIcon, WhatsAppIcon } from "@/components/icons";

export function ManualVotePacks({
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
  const [operator, setOperator] = useState<ManualOperator>(MANUAL_OPERATORS[0]);
  const [email, setEmail] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const pack = packs.find((item) => item.id === selected) ?? null;
  const channel = manualChannel(operator);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pack) return;
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/paiement/manuel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId,
          packId: pack.id,
          email,
          operator,
          transactionId,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.reference) {
        setError(data.error ?? "La commande n'a pas pu être enregistrée. Réessayez.");
        return;
      }
      setReference(data.reference);
    } catch {
      setError("Connexion impossible. Veuillez réessayer.");
    } finally {
      setPending(false);
    }
  }

  if (reference) {
    return (
      <div className={embedded ? "" : "card p-6"}>
        <span className="grid h-11 w-11 place-items-center rounded-full bg-success/10 text-success">
          <HeartIcon className="h-5 w-5" />
        </span>
        <p className="mt-4 font-serif text-2xl">Commande enregistrée</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Référence <span className="font-mono text-ink">{reference}</span>. Montant attendu :{" "}
          <span className="font-medium text-ink">{pack ? formatGnf(pack.amount) : ""}</span> pour{" "}
          <span className="font-medium text-ink">{pack?.votes}</span> vote(s). Le comité contrôle le
          montant reçu (sous 24 h) avant de créditer les votes pour {candidateName}.
        </p>
        <a
          href={`${manualPayment.whatsapp}?text=${encodeURIComponent(
            `Bonjour, j'ai acheté des votes pour ${candidateName}. Référence : ${reference}`,
          )}`}
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline mt-5 w-full"
        >
          <WhatsAppIcon className="h-4 w-4" />
          Envoyer le reçu sur WhatsApp
        </a>
      </div>
    );
  }

  return (
    <div className={embedded ? "" : "card p-5 sm:p-6"}>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-bordeaux/8 text-bordeaux">
          <HeartIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold">
            Votes supplémentaires
          </p>
          <p className="font-serif text-xl leading-tight">Soutenir {candidateName}</p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-5">
        <div className="grid gap-2 sm:grid-cols-3">
          {packs.map((item) => {
            const active = item.id === selected;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setSelected(item.id);
                  setConfirmed(false);
                }}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-3 text-left transition ${
                  active
                    ? "border-gold bg-gold/10 ring-1 ring-gold/30"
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

        {pack && (
          <div className="border border-gold/40 bg-gold/8 px-4 py-3 text-sm leading-relaxed">
            <p>
              Montant à envoyer :{" "}
              <span className="font-serif text-xl text-ink">{formatGnf(pack.amount)}</span> pour{" "}
              <span className="font-medium text-ink">
                {pack.votes} {pack.votes > 1 ? "votes" : "vote"}
              </span>
              .
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              C&apos;est ce montant exact qui détermine le nombre de votes : 5 000 GNF = 1 vote,
              20 000 GNF = 5 votes, 35 000 GNF = 10 votes. Un montant inférieur ne donne pas plus de
              votes.
            </p>
          </div>
        )}

        <div>
          <p className="label">Moyen de paiement</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {MANUAL_OPERATORS.map((id) => {
              const option = manualChannel(id);
              const active = id === operator;
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => {
                    setOperator(id);
                    setConfirmed(false);
                  }}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-3 text-left transition ${
                    active
                      ? "border-gold bg-gold/10 ring-1 ring-gold/30"
                      : "border-sand bg-cream hover:border-gold/50"
                  }`}
                >
                  <span className="block text-sm font-medium">{option.label}</span>
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {option.number || "Visa / Mastercard"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <ol className="space-y-2 border border-sand bg-cream/70 px-4 py-4 text-sm leading-relaxed text-ink-soft">
          {operator === "card-international" ? (
            <>
              <li>
                <span className="font-medium text-ink">1.</span> Demandez le lien de paiement
                sécurisé sur WhatsApp au{" "}
                <span className="font-medium text-ink">{manualPayment.whatsappLabel}</span>.
              </li>
              <li>
                <span className="font-medium text-ink">2.</span> Réglez{" "}
                <span className="font-medium text-ink">{pack ? formatGnf(pack.amount) : ""}</span> par
                carte Visa ou Mastercard ; le montant est débité en francs guinéens et converti par
                votre banque.
              </li>
            </>
          ) : (
            <>
              <li>
                <span className="font-medium text-ink">1.</span>{" "}
                {operator === "mtn-momo-gh" ? (
                  <>
                    Envoyez l&apos;équivalent en cedis (GHS) de{" "}
                    <span className="font-medium text-ink">
                      {pack ? formatGnf(pack.amount) : ""}
                    </span>{" "}
                    au <span className="font-medium text-ink">{channel.number}</span> (
                    {channel.label}).
                  </>
                ) : (
                  <>
                    Envoyez{" "}
                    <span className="font-medium text-ink">
                      {pack ? formatGnf(pack.amount) : ""}
                    </span>{" "}
                    au <span className="font-medium text-ink">{channel.number}</span> (
                    {channel.label}).
                  </>
                )}
              </li>
              <li>
                <span className="font-medium text-ink">2.</span> Vérifiez que le bénéficiaire
                affiché est{" "}
                <span className="font-medium text-ink">{manualPayment.recipient}</span>.
              </li>
            </>
          )}
          <li>
            <span className="font-medium text-ink">3.</span> Revenez ici avec l&apos;identifiant de
            transaction reçu et remplissez le formulaire.
          </li>
        </ol>

        {operator === "card-international" ? (
          <a
            href={`${manualPayment.whatsapp}?text=${encodeURIComponent(
              `Bonjour, je souhaite payer ${pack ? pack.votes : ""} vote(s) pour ${candidateName} (${pack ? formatGnf(pack.amount) : ""}) par carte bancaire.`,
            )}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline w-full"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Demander le lien de paiement
          </a>
        ) : (
          <p className="text-xs leading-relaxed text-ink-muted">{channel.note}</p>
        )}

        <div>
          <label className="label" htmlFor="manual-email">
            Votre adresse e-mail
          </label>
          <input
            id="manual-email"
            type="email"
            required
            autoComplete="email"
            className="input"
            placeholder="prenom@exemple.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="manual-transaction">
            Identifiant de transaction
          </label>
          <input
            id="manual-transaction"
            required
            minLength={4}
            maxLength={40}
            autoComplete="off"
            className="input uppercase"
            placeholder="Ex. MP240612.1234.A56789"
            value={transactionId}
            onChange={(event) => setTransactionId(event.target.value.toUpperCase())}
          />
          <p className="mt-1 text-xs text-ink-muted">
            Il figure dans le SMS ou le message de confirmation de votre opérateur.
          </p>
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <label className="flex items-start gap-2 border border-sand bg-cream/70 px-3 py-3 text-xs leading-relaxed text-ink-soft">
          <input
            type="checkbox"
            required
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#c9a24b]"
          />
          <span>
            {operator === "mtn-momo-gh"
              ? `J'ai envoyé l'équivalent en cedis convenu avec le comité pour ${pack ? pack.votes : 0} vote(s).`
              : `J'ai envoyé exactement ${pack ? formatGnf(pack.amount) : ""} avec l'identifiant ci-dessus.`}
          </span>
        </label>

        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={pending || !pack || !confirmed}
        >
          {pending ? "Enregistrement…" : "J'ai payé, enregistrer ma commande"}
        </button>

        <p className="text-center text-xs leading-relaxed text-ink-muted">
          Vos votes sont ajoutés après vérification du paiement par le comité, sous 24 h. Besoin
          d&apos;aide ?{" "}
          <a
            href={manualPayment.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="text-gold underline-offset-4 hover:underline"
          >
            WhatsApp {manualPayment.whatsappLabel}
          </a>
          . Le like gratuit reste disponible.
        </p>
      </form>
    </div>
  );
}
