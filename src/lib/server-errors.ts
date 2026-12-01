/**
 * Turns database errors into short French messages for the browser.
 * The raw error (table names, constraints, SQL details) is logged on the
 * server only, never sent to the client.
 */

const KNOWN: Record<string, string> = {
  not_authenticated: "Session expirée, reconnectez-vous.",
  forbidden: "Action réservée aux administrateurs.",
  forbidden_target: "Seul un administrateur peut modifier ce compte.",
  forbidden_role: "Un éditeur ne peut attribuer que le rôle laboratoire.",
  cannot_modify_self: "Vous ne pouvez pas modifier votre propre compte.",
  last_admin: "Il doit rester au moins un administrateur actif.",
  not_found: "Élément introuvable.",
  not_submitted: "Ce médicament n'est pas en attente de validation.",
  note_required: "Indiquez au laboratoire ce qu'il doit corriger.",
  invalid_decision: "Décision inconnue.",
};

type DbError = { message?: string; code?: string } | null | undefined;

export function clientError(error: DbError, fallback = "L'opération a échoué. Réessayez.") {
  const message = error?.message ?? "";
  console.error("[server]", error?.code ?? "", message);

  if (KNOWN[message]) return new Error(KNOWN[message]);
  // Messages raised in French by our own triggers are safe to show as-is.
  if (
    error?.code === "42501" &&
    /^[A-ZÉ][^\n]{0,160}$/.test(message) &&
    !message.includes("policy")
  ) {
    return new Error(message);
  }
  if (error?.code === "42501") return new Error("Action non autorisée pour votre compte.");
  if (error?.code === "23505") return new Error("Cet élément existe déjà.");
  return new Error(fallback);
}
