import { createFileRoute } from "@tanstack/react-router";
import { Eye, Languages, PlayCircle, ScanLine } from "lucide-react";

import { PageHero } from "@/components/site/PageHero";

export const Route = createFileRoute("/_site/fonctionnement")({
  head: () => ({
    meta: [
      { title: "Comment ça marche — SPIS" },
      {
        name: "description",
        content:
          "Scannez, accédez, choisissez votre langue et comprenez : le parcours d'accès à une notice médicamenteuse numérique en quatre étapes.",
      },
      { property: "og:title", content: "Comment fonctionne SPIS" },
      {
        property: "og:description",
        content: "Quatre étapes pour accéder à une notice médicamenteuse en vidéo et en 3 langues.",
      },
    ],
  }),
  component: HowItWorksPage,
});

const STEPS = [
  {
    n: "01",
    title: "Scannez",
    text: "Scannez le QR code présent sur l'emballage du médicament.",
    icon: ScanLine,
  },
  {
    n: "02",
    title: "Accédez",
    text: "La notice numérique s'ouvre instantanément dans votre navigateur.",
    icon: Eye,
  },
  {
    n: "03",
    title: "Choisissez",
    text: "Choisissez la langue dans laquelle vous souhaitez recevoir l'information.",
    icon: Languages,
  },
  {
    n: "04",
    title: "Comprenez",
    text: "Regardez la vidéo explicative et consultez les informations disponibles.",
    icon: PlayCircle,
  },
];

function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="Comment ça marche"
        title="Du QR code à la compréhension, en quatre étapes"
        subtitle="Le parcours est pensé mobile-first : le QR code est principalement scanné depuis un téléphone."
      />

      <section className="container-page py-16">
        <ol className="relative grid gap-8 lg:grid-cols-4">
          <span
            aria-hidden
            className="absolute top-8 right-0 left-0 hidden h-px bg-border lg:block"
          />
          {STEPS.map((s) => (
            <li key={s.n} className="relative">
              <div className="relative z-10 flex size-16 items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-soft">
                <s.icon className="size-6" />
              </div>
              <p className="mt-5 font-display text-sm font-extrabold text-primary">{s.n}</p>
              <h2 className="mt-1 text-xl font-bold">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-border bg-surface">
        <div className="container-page py-16">
          <h2 className="text-2xl font-bold">Côté professionnel</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              "Créer le médicament et ses informations",
              "Rédiger la notice en français, wolof et anglais, avec vidéo et audio",
              "Envoyer en validation",
              "Validation par un pharmacien SPIS, puis publication",
            ].map((t, i) => (
              <div key={t} className="rounded-2xl border border-border bg-card p-6">
                <span className="font-serif text-4xl text-primary" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-3 text-sm leading-relaxed">{t}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
