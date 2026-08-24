import { Link } from "@tanstack/react-router";
import { Clock, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export function PendingAccountNotice({ status }: { status: string }) {
  const suspended = status === "suspendu";
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
      <div className="flex items-start gap-4">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
            suspended ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-warning-foreground"
          }`}
        >
          {suspended ? <ShieldAlert className="size-5" /> : <Clock className="size-5" />}
        </span>
        <div className="min-w-0">
          <p className="font-display text-base font-bold">
            {suspended ? "Compte suspendu" : "Compte en attente de validation"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {suspended
              ? "Votre accès a été suspendu par l'administrateur SPIS. Contactez-nous pour rétablir vos attributions."
              : "Votre e-mail est confirmé. L'administrateur SPIS doit maintenant valider votre compte et vous attribuer les droits laboratoire, fabricant ou distributeur avant que vous puissiez créer des médicaments et des notices."}
          </p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link to="/contact">Contacter l'administrateur</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
