import { AlertTriangle } from "lucide-react";

export function Disclaimer({ text }: { text?: string }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm text-foreground">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" />
      <p>
        {text ??
          "Les contenus médicaux publiés doivent être vérifiés et validés conformément au processus réglementaire applicable. Cette plateforme est un canal de diffusion numérique et ne remplace pas l'avis d'un professionnel de santé."}
      </p>
    </div>
  );
}
