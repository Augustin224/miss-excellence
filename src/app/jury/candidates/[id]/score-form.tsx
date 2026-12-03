"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveScores } from "@/app/jury/actions";
import type { Criterion } from "@/lib/types";

interface ScoreFormProps {
  candidateId: string;
  criteria: Criterion[];
  initial: Record<string, { score: number | null; comment: string }>;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary w-full" type="submit" disabled={pending}>
      {pending ? "Enregistrement…" : "Enregistrer mes notes"}
    </button>
  );
}

export function ScoreForm({ candidateId, criteria, initial }: ScoreFormProps) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const state: Record<string, string> = {};
    for (const criterion of criteria) {
      const score = initial[criterion.id]?.score;
      state[criterion.id] = score === null || score === undefined ? "" : String(score);
    }
    return state;
  });

  const summary = useMemo(() => {
    let weighted = 0;
    let weight = 0;
    let scored = 0;
    for (const criterion of criteria) {
      const raw = values[criterion.id];
      if (raw === "" || raw === undefined) continue;
      const note = Number.parseInt(raw, 10);
      if (!Number.isFinite(note) || note < 0 || note > 10) continue;
      weighted += note * criterion.weight;
      weight += criterion.weight;
      scored += 1;
    }
    return { average: weight > 0 ? weighted / weight : null, scored };
  }, [values, criteria]);

  return (
    <form action={saveScores} className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
      <input type="hidden" name="candidateId" value={candidateId} />

      <div className="space-y-4">
        {criteria.map((criterion, index) => {
          const stored = initial[criterion.id];
          return (
            <section key={criterion.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    Critère {String(index + 1).padStart(2, "0")}
                  </p>
                  <h2 className="mt-1 font-serif text-xl leading-tight">{criterion.label}</h2>
                  {criterion.description && (
                    <p className="mt-1 max-w-lg text-sm leading-relaxed text-ink-soft">
                      {criterion.description}
                    </p>
                  )}
                </div>
                <span className="badge border border-gold/30 bg-gold/10 text-gold">
                  ×{criterion.weight}
                </span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-[150px_1fr]">
                <div>
                  <label className="label" htmlFor={`score_${criterion.id}`}>
                    Note /10
                  </label>
                  <select
                    id={`score_${criterion.id}`}
                    name={`score_${criterion.id}`}
                    className="select"
                    value={values[criterion.id] ?? ""}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [criterion.id]: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="" disabled>
                      —
                    </option>
                    {Array.from({ length: 11 }, (_, note) => (
                      <option key={note} value={note}>
                        {note}/10
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label" htmlFor={`comment_${criterion.id}`}>
                    Commentaire (facultatif)
                  </label>
                  <textarea
                    id={`comment_${criterion.id}`}
                    name={`comment_${criterion.id}`}
                    className="textarea"
                    defaultValue={stored?.comment ?? ""}
                    maxLength={500}
                    rows={2}
                    placeholder="Vos observations sur ce critère…"
                  />
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card space-y-4 p-5">
          <div>
            <p className="eyebrow">Votre évaluation</p>
            <p className="mt-2 font-serif text-4xl text-bordeaux">
              {summary.average === null ? "—" : summary.average.toFixed(2)}
              <span className="ml-1 text-base text-ink-muted">/10</span>
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {summary.scored} critère{summary.scored > 1 ? "s" : ""} noté
              {summary.scored > 1 ? "s" : ""} sur {criteria.length}
            </p>
          </div>

          <div className="rule" />

          <ul className="space-y-1.5 text-xs text-ink-soft">
            {criteria.map((criterion) => (
              <li key={criterion.id} className="flex items-center justify-between gap-3">
                <span className="truncate">{criterion.label}</span>
                <span className="shrink-0 font-medium">
                  {values[criterion.id] === "" ? "—" : `${values[criterion.id]}/10`}
                  <span className="ml-1 text-ink-muted">×{criterion.weight}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="rule" />

          <SubmitButton />
          <p className="text-[0.7rem] leading-relaxed text-ink-muted">
            La moyenne pondérée est recalculée automatiquement par le comité après clôture.
            Vous pouvez modifier vos notes à tout moment.
          </p>
        </div>
      </aside>
    </form>
  );
}
