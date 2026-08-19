import { createFileRoute } from "@tanstack/react-router";

import { Disclaimer } from "@/components/site/Disclaimer";
import { PageHero } from "@/components/site/PageHero";

export const Route = createFileRoute("/_site/conditions")({
  head: () => ({
    meta: [
      { title: "Conditions d'utilisation — NoticeMed" },
      {
        name: "description",
        content:
          "Conditions d'utilisation de la plateforme NoticeMed : responsabilités des organisations, validation des contenus et limites d'usage.",
      },
      { property: "og:title", content: "Conditions d'utilisation — NoticeMed" },
      {
        property: "og:description",
        content: "Règles d'usage de la plateforme de notices électroniques multilingues.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Légal" title="Conditions d'utilisation" />
      <section className="container-page max-w-3xl space-y-6 py-16 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-lg font-bold text-foreground">Objet de la plateforme</h2>
        <p>
          NoticeMed est une plateforme de diffusion numérique, multilingue et accessible de
          l'information médicamenteuse validée. Elle ne remplace pas automatiquement les notices
          réglementaires papier.
        </p>
        <h2 className="text-lg font-bold text-foreground">Responsabilité des contenus</h2>
        <p>
          Les contenus textuels, traductions et vidéos sont fournis par les organisations autorisées,
          qui en restent responsables. Chaque contenu suit un processus de validation avant
          publication.
        </p>
        <h2 className="text-lg font-bold text-foreground">Accès professionnel</h2>
        <p>
          L'accès à l'espace professionnel est réservé aux acteurs autorisés du secteur
          pharmaceutique et soumis à validation du compte.
        </p>
        <Disclaimer />
        <p className="text-xs">
          Ce document est un modèle de démonstration et devra être finalisé avec le cadre
          réglementaire applicable.
        </p>
      </section>
    </>
  );
}
