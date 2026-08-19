import { createFileRoute } from "@tanstack/react-router";
import { Linkedin } from "lucide-react";

import founderPhoto from "@/assets/mamadou-mbacke-niane.jpg.asset.json";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos — SPIS" },
      {
        name: "description",
        content:
          "SPIS est un projet initié par Mamadou Mbacke NIANE, pharmacien, pour rendre l'information médicamenteuse plus accessible.",
      },
      { property: "og:title", content: "À propos de SPIS" },
      {
        property: "og:description",
        content: "Projet initié par Mamadou Mbacke NIANE, pharmacien.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="À propos"
        title="Un projet porté par un pharmacien"
        subtitle="SPIS est né d'un constat simple : l'information sur les médicaments doit être compréhensible par tous, dans la langue de chacun."
      />

      <section className="container-page py-16">
        <div className="grid items-start gap-10 rounded-3xl border border-border bg-card p-8 shadow-soft md:grid-cols-[280px_1fr] md:p-12">
          <img
            src={founderPhoto.url}
            alt="Portrait de Mamadou Mbacke NIANE, pharmacien et initiateur du projet SPIS"
            width={979}
            height={1000}
            className="aspect-square w-full rounded-2xl border border-border object-cover shadow-soft"
          />
          <div>
            <h2 className="text-3xl font-extrabold">Mamadou Mbacke NIANE</h2>
            <p className="mt-2 text-muted-foreground">Pharmacien — Initiateur du projet</p>
            <Button asChild variant="outline" className="mt-6">
              <a
                href="https://sn.linkedin.com/in/mamadou-mbacke-niane-786885199"
                target="_blank"
                rel="noreferrer noopener"
              >
                <Linkedin className="size-4" /> Voir le profil LinkedIn
              </a>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
