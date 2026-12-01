import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/site/PageHero";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/_site/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — SPIS" },
      {
        name: "description",
        content:
          "Questions fréquentes sur les notices électroniques multilingues, les QR codes, la validation des contenus et l'accès sans compte.",
      },
      { property: "og:title", content: "FAQ SPIS" },
      {
        property: "og:description",
        content: "Réponses aux questions fréquentes sur la plateforme de notices numériques.",
      },
    ],
  }),
  component: FaqPage,
});

const FAQ = [
  {
    q: "Faut-il créer un compte pour consulter une notice ?",
    a: "Non. La page publique d'un médicament s'ouvre directement après le scan du QR code, sans compte, sans mot de passe et sans inscription.",
  },
  {
    q: "La plateforme remplace-t-elle la notice papier ?",
    a: "Non. SPIS est un canal de diffusion numérique, multilingue et accessible de l'information médicamenteuse validée. Elle ne remplace pas automatiquement les notices réglementaires papier.",
  },
  {
    q: "Qui produit les contenus et les vidéos ?",
    a: "Les contenus, traductions et vidéos sont fournis par les organisations autorisées et passent par un processus de validation avant publication. Aucune traduction médicale n'est générée automatiquement.",
  },
  {
    q: "Le QR code change-t-il quand la notice est mise à jour ?",
    a: "Non. Le QR code pointe vers la page permanente du médicament. Les contenus peuvent être mis à jour et versionnés sans réimprimer le QR code.",
  },
  {
    q: "Quelles langues sont disponibles ?",
    a: "Français, wolof et anglais au lancement. D'autres langues pourront être ajoutées ultérieurement.",
  },
  {
    q: "Quelles données sont collectées ?",
    a: "Uniquement des statistiques de consultation agrégées (nombre de scans, langue choisie). Aucune donnée personnelle sensible n'est collectée.",
  },
];

function FaqPage() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Questions fréquentes" />
      <section aria-labelledby="faq-liste" className="container-page py-16">
        <h2 id="faq-liste" className="sr-only">
          Liste des questions
        </h2>
        <Accordion type="single" collapsible className="mx-auto max-w-3xl">
          {FAQ.map((item, i) => (
            <AccordionItem key={item.q} value={`item-${i}`}>
              <AccordionTrigger className="min-h-14 text-left text-base font-semibold">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </>
  );
}
