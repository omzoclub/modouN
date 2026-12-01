import { AlertTriangle } from "lucide-react";

export function Disclaimer({ text }: { text?: string }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-amber-soft p-4 text-sm text-amber-ink">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>
        {text ??
          "Les contenus médicaux publiés doivent être vérifiés et validés conformément au processus réglementaire applicable. Cette plateforme est un canal de diffusion numérique et ne remplace pas l'avis d'un professionnel de santé."}
      </p>
    </div>
  );
}
