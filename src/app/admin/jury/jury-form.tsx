"use client";

import { useActionState } from "react";
import { createJuryAccount } from "../actions";

export function JuryForm() {
  const [state, formAction, pending] = useActionState(createJuryAccount, null);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="jury-name">
            Nom complet
          </label>
          <input
            id="jury-name"
            name="full_name"
            required
            maxLength={120}
            className="input"
            placeholder="Ex. : Nadia Berrada"
          />
        </div>
        <div>
          <label className="label" htmlFor="jury-email">
            Adresse e-mail
          </label>
          <input
            id="jury-email"
            name="email"
            type="email"
            required
            className="input"
            placeholder="jury@exemple.com"
          />
        </div>
        <div>
          <label className="label" htmlFor="jury-password">
            Mot de passe initial
          </label>
          <input
            id="jury-password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="input"
            placeholder="8 caractères minimum"
          />
        </div>
      </div>

      {state?.error && (
        <p className="rounded-lg bg-danger/8 px-3 py-2 text-sm text-danger">{state.error}</p>
      )}
      {state?.success && (
        <p className="rounded-lg bg-success/8 px-3 py-2 text-sm text-success">{state.success}</p>
      )}

      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? "Création…" : "Créer le compte jury"}
      </button>
    </form>
  );
}
