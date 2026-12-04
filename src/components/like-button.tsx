"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HeartIcon } from "@/components/icons";

export function LikeButton({
  candidateId,
  candidateName,
  initialCount,
  initialLiked,
  votingOpen,
}: {
  candidateId: string;
  candidateName: string;
  initialCount: number;
  initialLiked: boolean;
  votingOpen: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bump, setBump] = useState(0);

  async function like() {
    if (liked || pending) return;
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Le like n'a pas pu être enregistré.");
        return;
      }
      setLiked(true);
      setCount(Number(data.likeCount ?? count + 1));
      setBump((value) => value + 1);
      router.refresh();
    } catch {
      setError("Connexion impossible. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  if (!votingOpen) {
    return (
      <div className="border border-sand bg-cream/70 p-5 sm:p-6">
        <p className="font-serif text-2xl">Likes fermés</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Les likes du public sont momentanément fermés. Revenez bientôt pour soutenir{" "}
          {candidateName}.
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
            Like du public
          </p>
          <p className="font-serif text-xl leading-tight">Soutenir {candidateName}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <p key={bump} className="animate-rise">
          <span className="font-serif text-4xl leading-none">{count}</span>{" "}
          <span className="text-sm text-ink-muted">{count > 1 ? "likes" : "like"}</span>
        </p>
        <button
          type="button"
          onClick={like}
          disabled={liked || pending}
          className={
            liked
              ? "btn inline-flex items-center gap-2 border border-bordeaux/30 bg-bordeaux/8 text-bordeaux"
              : "btn btn-primary inline-flex items-center gap-2"
          }
        >
          <HeartIcon className={liked ? "h-4 w-4 text-bordeaux" : "h-4 w-4"} filled={liked} />
          {pending ? "Enregistrement…" : liked ? "Vous aimez déjà" : `Liker ${candidateName}`}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        Un like par personne, sans inscription. Le compteur est public et compte pour le classement.
        Les votes payants restent disponibles pour soutenir davantage.
      </p>
    </div>
  );
}
