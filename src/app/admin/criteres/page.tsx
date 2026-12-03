import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { deleteCriterionAction, saveCriterionAction } from "../actions";
import type { Criterion } from "@/lib/types";

export const metadata: Metadata = { title: "Critères du jury" };

const messages: Record<string, string> = {
  saved: "Barème enregistré.",
  deleted: "Critère supprimé.",
  label: "Le libellé est requis (120 caractères maximum).",
  weight: "Le coefficient doit être compris entre 1 et 10.",
  save: "L'enregistrement a échoué.",
};

export default async function AdminCriteresPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("criteria")
    .select("id, label, description, weight, position, active")
    .order("position", { ascending: true });

  const criteria = (data ?? []) as Criterion[];
  const feedback = typeof params.error === "string" ? params.error : params.saved === "1" ? "saved" : params.deleted === "1" ? "deleted" : null;

  return (
    <div>
      <header className="max-w-2xl">
        <p className="eyebrow">Barème d&apos;évaluation</p>
        <h1 className="mt-2 font-serif text-4xl">Critères du jury</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Chaque critère est noté sur 10 par les membres du jury. Les coefficients déterminent le
          poids de chaque critère dans la moyenne finale.
        </p>
      </header>

      {feedback && (
        <div
          className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
            feedback === "saved" || feedback === "deleted"
              ? "border-success/25 bg-success/5 text-success"
              : "border-danger/25 bg-danger/5 text-danger"
          }`}
        >
          {messages[feedback] ?? "Une erreur est survenue."}
        </div>
      )}

      <div className="mt-8 space-y-4">
        {criteria.map((criterion) => (
          <article key={criterion.id} className="card p-5">
            <form action={saveCriterionAction} className="space-y-4">
              <input type="hidden" name="id" value={criterion.id} />
              <div className="grid gap-4 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
                <div>
                  <label className="label" htmlFor={`label-${criterion.id}`}>
                    Libellé
                  </label>
                  <input
                    id={`label-${criterion.id}`}
                    name="label"
                    required
                    maxLength={120}
                    defaultValue={criterion.label}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor={`weight-${criterion.id}`}>
                    Coefficient
                  </label>
                  <input
                    id={`weight-${criterion.id}`}
                    name="weight"
                    type="number"
                    min={1}
                    max={10}
                    required
                    defaultValue={criterion.weight}
                    className="input w-24"
                  />
                </div>
                <div>
                  <label className="label" htmlFor={`position-${criterion.id}`}>
                    Ordre
                  </label>
                  <input
                    id={`position-${criterion.id}`}
                    name="position"
                    type="number"
                    min={0}
                    defaultValue={criterion.position}
                    className="input w-20"
                  />
                </div>
                <label className="flex items-center gap-2 pb-2.5 text-sm text-ink-soft">
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={criterion.active}
                    className="h-4 w-4 accent-bordeaux"
                  />
                  Actif
                </label>
              </div>
              <div>
                <label className="label" htmlFor={`description-${criterion.id}`}>
                  Description
                </label>
                <input
                  id={`description-${criterion.id}`}
                  name="description"
                  maxLength={300}
                  defaultValue={criterion.description}
                  className="input"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                Enregistrer
              </button>
            </form>

            <details className="mt-3 border-t border-sand pt-3">
              <summary className="cursor-pointer text-xs text-ink-muted hover:text-danger">
                Supprimer ce critère
              </summary>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
                <span>Les notes déjà saisies sur ce critère seront supprimées.</span>
                <form action={deleteCriterionAction}>
                  <input type="hidden" name="id" value={criterion.id} />
                  <button type="submit" className="btn btn-danger btn-sm">
                    Confirmer la suppression
                  </button>
                </form>
              </div>
            </details>
          </article>
        ))}

        {criteria.length === 0 && (
          <p className="card p-6 text-sm text-ink-soft">
            Aucun critère pour le moment. Ajoutez-en un ci-dessous.
          </p>
        )}
      </div>

      <section className="card mt-8 border-dashed p-5">
        <h2 className="font-serif text-2xl">Ajouter un critère</h2>
        <form action={saveCriterionAction} className="mt-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-[1fr_auto_auto] md:items-end">
            <div>
              <label className="label" htmlFor="new-label">
                Libellé
              </label>
              <input id="new-label" name="label" required maxLength={120} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="new-weight">
                Coefficient
              </label>
              <input
                id="new-weight"
                name="weight"
                type="number"
                min={1}
                max={10}
                required
                defaultValue={1}
                className="input w-24"
              />
            </div>
            <div>
              <label className="label" htmlFor="new-position">
                Ordre
              </label>
              <input
                id="new-position"
                name="position"
                type="number"
                min={0}
                defaultValue={criteria.length + 1}
                className="input w-20"
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="new-description">
              Description
            </label>
            <input id="new-description" name="description" maxLength={300} className="input" />
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" name="active" defaultChecked className="h-4 w-4 accent-bordeaux" />
            Critère actif dès la création
          </label>
          <button type="submit" className="btn btn-primary btn-sm">
            Ajouter le critère
          </button>
        </form>
      </section>
    </div>
  );
}
