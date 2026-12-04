"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { HeartIcon } from "@/components/icons";

type Stage = "email" | "code" | "done";

export function VoteForm({
  candidateId,
  candidateName,
  votingOpen,
}: {
  candidateId: string;
  candidateName: string;
  votingOpen: boolean;
}) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/vote/request-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, candidateId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Une erreur est survenue.");
        return;
      }
      if (data.directVote) {
        setStage("done");
        router.refresh();
        return;
      }
      setStage("code");
      if (data.devCode) {
        setDevCode(data.devCode);
        setCode(data.devCode);
      }
    } catch {
      setError("Connexion impossible. Veuillez réessayer.");
    } finally {
      setPending(false);
    }
  }

  async function confirmCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/vote/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, candidateId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Code invalide.");
        return;
      }
      setStage("done");
      router.refresh();
    } catch {
      setError("Connexion impossible. Veuillez réessayer.");
    } finally {
      setPending(false);
    }
  }

  if (!votingOpen) {
    return (
      <div className="border border-sand bg-cream/70 p-5 sm:p-6">
        <p className="font-serif text-2xl">Votes fermés</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Le vote du public est momentanément fermé. Revenez bientôt pour soutenir {candidateName}.
        </p>
      </div>
    );
  }

  if (stage === "done") {
    return (
      <div className="border border-success/25 bg-success/5 p-5 sm:p-6">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-success/10 text-success">
          <HeartIcon className="h-5 w-5" />
        </span>
        <p className="mt-4 font-serif text-2xl">Votre vote est enregistré</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Merci pour {candidateName} ! Vous pourrez voter à nouveau dans 12 heures avec une autre
          adresse ou la même.
        </p>
      </div>
    );
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-bordeaux/8 text-bordeaux">
          <HeartIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold">
            Vote du public
          </p>
          <p className="font-serif text-xl leading-tight">Soutenir {candidateName}</p>
        </div>
      </div>

      {stage === "email" ? (
        <form onSubmit={requestCode} className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="vote-email">
              Votre adresse e-mail
            </label>
            <input
              id="vote-email"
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
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Enregistrement…" : `Voter pour ${candidateName}`}
          </button>
          <p className="text-center text-xs leading-relaxed text-ink-muted">
            Un vote gratuit par adresse e-mail toutes les 12 heures.
          </p>
        </form>
      ) : (
        <form onSubmit={confirmCode} className="mt-5 space-y-4">
          <div className="bg-cream/80 px-4 py-3 text-sm text-ink-soft">
            Code envoyé à <span className="font-medium text-ink">{email}</span>
            {devCode && (
              <span className="mt-1 block text-xs text-warning">
                Mode démo — code affiché ici car l&apos;e-mail n&apos;est pas configuré : {devCode}
              </span>
            )}
          </div>
          <div>
            <label className="label" htmlFor="vote-code">
              Code de confirmation
            </label>
            <input
              id="vote-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              className="input text-center text-lg tracking-[0.5em]"
              placeholder="000000"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Vérification…" : "Confirmer mon vote"}
          </button>
          <button
            type="button"
            className="w-full text-center text-xs text-ink-muted underline-offset-4 hover:underline"
            onClick={() => {
              setStage("email");
              setCode("");
              setDevCode(null);
              setError(null);
            }}
          >
            Utiliser une autre adresse e-mail
          </button>
        </form>
      )}
    </div>
  );
}
