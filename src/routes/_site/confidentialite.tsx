import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/site/PageHero";

export const Route = createFileRoute("/_site/confidentialite")({
  head: () => ({
    meta: [
      { title: "Confidentialité — NoticeMed" },
      {
        name: "description",
        content:
          "Politique de confidentialité de NoticeMed : données de consultation agrégées, aucune collecte de données personnelles sensibles.",
      },
      { property: "og:title", content: "Confidentialité — NoticeMed" },
      {
        property: "og:description",
        content: "Comment NoticeMed traite les données de consultation des notices.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Légal" title="Confidentialité" />
      <section className="container-page max-w-3xl space-y-6 py-16 text-sm leading-relaxed text-muted-foreground">
        <p>
          La consultation d'une notice ne nécessite aucun compte, aucun mot de passe et aucune
          inscription.
        </p>
        <h2 className="text-lg font-bold text-foreground">Données de consultation</h2>
        <p>
          La plateforme mesure des statistiques agrégées et non nominatives : nombre de consultations
          d'une notice, langue sélectionnée, type d'appareil et pays approximatif. Ces données
          servent uniquement à améliorer l'accessibilité de l'information.
        </p>
        <h2 className="text-lg font-bold text-foreground">Aucune donnée sensible</h2>
        <p>
          Aucune donnée de santé, aucune donnée personnelle sensible et aucun identifiant permettant
          d'identifier directement un patient ne sont collectés.
        </p>
        <h2 className="text-lg font-bold text-foreground">Comptes professionnels</h2>
        <p>
          Les organisations autorisées disposent de comptes dont les données sont cloisonnées par
          organisation. Les actions importantes sont journalisées à des fins de traçabilité.
        </p>
        <p className="text-xs">
          Ce document est un modèle de démonstration et devra être finalisé avec le cadre
          réglementaire applicable.
        </p>
      </section>
    </>
  );
}
