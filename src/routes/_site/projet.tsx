import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";

import { Disclaimer } from "@/components/site/Disclaimer";
import { PageHero } from "@/components/site/PageHero";

export const Route = createFileRoute("/_site/projet")({
  head: () => ({
    meta: [
      { title: "Le projet — NoticeMed" },
      {
        name: "description",
        content:
          "NoticeMed digitalise l'information médicamenteuse : une page numérique et un QR code unique par médicament, avec notices vidéo multilingues.",
      },
      { property: "og:title", content: "Le projet NoticeMed" },
      {
        property: "og:description",
        content:
          "Un médicament, une page numérique, un QR code unique, une notice vidéo multilingue.",
      },
    ],
  }),
  component: ProjectPage,
});

const PRINCIPLES = [
  "Un médicament correspond à une page numérique permanente.",
  "Chaque page dispose d'un QR code unique imprimable sur l'emballage.",
  "L'utilisateur choisit sa langue avant de consulter l'information.",
  "Les contenus passent par un processus de validation avant publication.",
  "La mise à jour d'un contenu ne modifie jamais le QR code déjà imprimé.",
];

function ProjectPage() {
  return (
    <>
      <PageHero
        eyebrow="Le projet"
        title="Digitaliser l'accès à l'information médicamenteuse"
        subtitle="NoticeMed est une plateforme de diffusion numérique, multilingue et accessible de l'information médicamenteuse validée. Elle ne remplace pas automatiquement les notices réglementaires papier."
      />

      <section className="container-page py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="text-2xl font-bold">Le principe</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Un médicament → une page numérique → un QR code unique → accès immédiat à la notice →
              choix de la langue → vidéo explicative. Ce parcours fonctionne depuis n'importe quel
              téléphone, sans compte et sans installation.
            </p>
            <ul className="mt-8 space-y-4">
              {PRINCIPLES.map((p) => (
                <li key={p} className="flex gap-3 text-sm leading-relaxed">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-accent" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h3 className="font-bold">Positionnement</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                La plateforme diffuse des contenus fournis et validés par les acteurs autorisés du
                secteur pharmaceutique. Aucun contenu n'est présenté comme automatiquement validé
                médicalement.
              </p>
            </div>
            <Disclaimer />
          </div>
        </div>
      </section>
    </>
  );
}
