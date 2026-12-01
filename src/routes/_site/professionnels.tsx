import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, FileCheck2, QrCode, Users } from "lucide-react";

import { Disclaimer } from "@/components/site/Disclaimer";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/professionnels")({
  head: () => ({
    meta: [
      { title: "Espace professionnel — SPIS" },
      {
        name: "description",
        content:
          "Laboratoires, distributeurs et importateurs : centralisez vos informations médicamenteuses, gérez vos contenus multilingues et générez vos QR codes.",
      },
      { property: "og:title", content: "SPIS pour les laboratoires et distributeurs" },
      {
        property: "og:description",
        content:
          "Gestion centralisée des notices numériques multilingues et génération automatique des QR codes.",
      },
    ],
  }),
  component: ProsPage,
});

const FEATURES = [
  {
    icon: FileCheck2,
    title: "Notices structurées",
    text: "Rubriques dédiées et workflow de validation avant publication.",
  },
  {
    icon: QrCode,
    title: "QR codes automatiques",
    text: "Un QR code unique et permanent par médicament, téléchargeable en PNG, SVG ou PDF.",
  },
  {
    icon: BarChart3,
    title: "Statistiques",
    text: "Consultations, langues utilisées et médicaments les plus consultés.",
  },
  {
    icon: Users,
    title: "Multi-utilisateurs",
    text: "Rôles administrateur, éditeur et validateur, cloisonnés par organisation.",
  },
];

function ProsPage() {
  return (
    <>
      <PageHero
        eyebrow="Professionnels"
        title="Vous êtes un laboratoire ou un distributeur ?"
        subtitle="Centralisez vos informations médicamenteuses, gérez vos contenus multilingues et générez automatiquement les QR codes associés à vos médicaments."
      >
        <div className="flex flex-wrap gap-3">
          <Button size="lg" variant="mint" className="rounded-full" asChild>
            <Link to="/auth">Créer un compte professionnel</Link>
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="rounded-full border border-white/25 text-on-night hover:bg-white/10 hover:text-on-night"
            asChild
          >
            <Link to="/auth">Se connecter</Link>
          </Button>
        </div>
      </PageHero>

      <section className="container-page py-16">
        <div className="grid gap-5 md:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="size-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold">{f.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-lg font-bold">Types d'organisation éligibles</h2>
          <ul className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            <li>Laboratoire pharmaceutique</li>
            <li>Distributeur</li>
            <li>Importateur</li>
            <li>Autre acteur autorisé</li>
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Après inscription, le compte reste <strong>en attente de validation</strong> avant
            l'accès complet à la plateforme.
          </p>
        </div>

        <div className="mt-10">
          <Disclaimer />
        </div>
      </section>
    </>
  );
}
