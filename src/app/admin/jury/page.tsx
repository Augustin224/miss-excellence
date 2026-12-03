import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { formatDateFr, initials } from "@/lib/format";
import { deleteJuryAccountAction, resetJuryPasswordAction } from "../actions";
import { JuryForm } from "./jury-form";

export const metadata: Metadata = { title: "Membres du jury" };

const messages: Record<string, { tone: "success" | "danger"; text: string }> = {
  reset: { tone: "success", text: "Mot de passe réinitialisé." },
  deleted: { tone: "success", text: "Compte du juré supprimé." },
  password: { tone: "danger", text: "Le nouveau mot de passe doit contenir au moins 8 caractères." },
  reset_failed: { tone: "danger", text: "La réinitialisation a échoué." },
};

export default async function AdminJuryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: jurors } = await supabase
    .from("profiles")
    .select("id, full_name, created_at")
    .eq("role", "jury")
    .order("created_at", { ascending: true });

  const emailById = new Map<string, string>();
  if (env.serviceRoleKey) {
    try {
      const admin = createAdminClient();
      const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      (data?.users ?? []).forEach((user) => {
        if (user.email) emailById.set(user.id, user.email);
      });
    } catch {
      // Les e-mails restent indisponibles si le service role n'est pas configuré.
    }
  }

  const feedback =
    typeof params.reset === "string" && !params.error
      ? messages.reset
      : params.deleted === "1"
        ? messages.deleted
        : params.error === "password"
          ? messages.password
          : params.error === "reset"
            ? messages.reset_failed
            : null;

  return (
    <div>
      <header className="max-w-2xl">
        <p className="eyebrow">Évaluation</p>
        <h1 className="mt-2 font-serif text-4xl">Membres du jury</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Créez un accès individuel pour chaque juré. Les identifiants sont à transmettre en privé ;
          le mot de passe peut être régénéré à tout moment.
        </p>
      </header>

      {feedback && (
        <div
          className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
            feedback.tone === "success"
              ? "border-success/25 bg-success/5 text-success"
              : "border-danger/25 bg-danger/5 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_1.4fr] xl:items-start">
        <section className="card p-6">
          <h2 className="font-serif text-2xl">Ajouter un juré</h2>
          <JuryForm />
          <p className="mt-4 border-t border-sand pt-4 text-xs leading-relaxed text-ink-muted">
            Le juré accède uniquement à son espace de notation. Il ne voit ni les compteurs de votes
            ni les notes des autres membres.
          </p>
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl">Comptes jury</h2>
            <span className="text-xs text-ink-muted">{jurors?.length ?? 0} membre{(jurors?.length ?? 0) > 1 ? "s" : ""}</span>
          </div>

          {(jurors ?? []).length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream/70 px-4 py-3 text-sm text-ink-soft">
              Aucun membre du jury enregistré pour le moment.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-sand">
              {(jurors ?? []).map((juror) => (
                <li key={juror.id} className="py-4">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cream font-serif text-sm text-gold">
                      {initials(juror.full_name || "J")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{juror.full_name || "Sans nom"}</p>
                      <p className="text-xs text-ink-muted">
                        {emailById.get(juror.id) ?? "e-mail indisponible"} · depuis le{" "}
                        {formatDateFr(juror.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 pl-0 sm:grid-cols-2 sm:pl-12">
                    <details className="rounded-lg border border-sand bg-cream/40 px-3 py-2">
                      <summary className="cursor-pointer text-xs text-ink-soft">
                        Réinitialiser le mot de passe
                      </summary>
                      <form action={resetJuryPasswordAction} className="mt-2 flex gap-2">
                        <input type="hidden" name="userId" value={juror.id} />
                        <input
                          type="password"
                          name="password"
                          required
                          minLength={8}
                          placeholder="Nouveau mot de passe"
                          className="input py-1.5 text-xs"
                        />
                        <button type="submit" className="btn btn-outline btn-sm shrink-0">
                          Appliquer
                        </button>
                      </form>
                    </details>

                    <details className="rounded-lg border border-danger/20 bg-danger/5 px-3 py-2">
                      <summary className="cursor-pointer text-xs text-danger">
                        Supprimer ce compte
                      </summary>
                      <form action={deleteJuryAccountAction} className="mt-2 flex items-center justify-between gap-2">
                        <input type="hidden" name="userId" value={juror.id} />
                        <span className="text-[0.68rem] text-ink-muted">
                          Les notes du juré seront supprimées.
                        </span>
                        <button type="submit" className="btn btn-danger btn-sm shrink-0">
                          Confirmer
                        </button>
                      </form>
                    </details>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
