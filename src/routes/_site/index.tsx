import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Accessibility,
  ArrowRight,
  Eye,
  Languages,
  Linkedin,
  PlayCircle,
  QrCode,
  RefreshCw,
  ScanLine,
  Sparkles,
  Video,
} from "lucide-react";

import heroIllustration from "@/assets/hero-illustration.png";
import founderPhoto from "@/assets/mamadou-mbacke-niane.jpg.asset.json";
import { Disclaimer } from "@/components/site/Disclaimer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LANGUAGES } from "@/lib/demo-data";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: "SPIS — Notices médicamenteuses multilingues par QR code" },
      {
        name: "description",
        content:
          "Plateforme numérique de diffusion de notices médicamenteuses validées : QR code unique, vidéo explicative et information disponible en français, wolof et anglais.",
      },
      { property: "og:title", content: "SPIS — L'information sur les médicaments, accessible à tous" },
      {
        property: "og:description",
        content:
          "Accédez à des notices médicamenteuses en vidéo et en plusieurs langues grâce à un simple QR code.",
      },
    ],
  }),
  component: HomePage,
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

const BENEFITS = [
  {
    icon: Accessibility,
    title: "Accessibilité",
    text: "Rendre l'information médicamenteuse plus facilement accessible.",
  },
  {
    icon: Languages,
    title: "Multilinguisme",
    text: "Permettre de consulter les contenus dans différentes langues.",
  },
  {
    icon: Video,
    title: "Vidéo",
    text: "Faciliter la compréhension grâce à des contenus audiovisuels.",
  },
  {
    icon: Sparkles,
    title: "Simplicité",
    text: "Aucune application à installer pour consulter une notice.",
  },
  {
    icon: QrCode,
    title: "QR Code",
    text: "Un accès rapide directement depuis l'emballage.",
  },
  {
    icon: RefreshCw,
    title: "Mise à jour",
    text: "Gérer les versions numériques des contenus depuis une plateforme centralisée.",
  },
];

function HomePage() {
  return (
    <>
      {/* HERO */}
      <section className="bg-hero-glow border-b border-border">
        <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary">
              <QrCode className="size-3.5" /> Notices électroniques multilingues
            </span>
            <h1 className="mt-6 text-4xl leading-[1.05] font-extrabold text-balance md:text-6xl">
              L'information sur les médicaments, accessible à tous.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Une plateforme numérique qui permet d'accéder à des notices médicamenteuses en vidéo
              et dans plusieurs langues grâce à un simple QR code.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/projet">
                  Découvrir le projet <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/m/$token" params={{ token: "8F72K9" }}>
                  Accéder à une notice
                </Link>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-2">
              {LANGUAGES.map((l) => (
                <span
                  key={l.code}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium shadow-soft"
                >
                  <span aria-hidden>{l.flag}</span> {l.label}
                </span>
              ))}
            </div>
          </div>

          <div className="animate-float">
            <img
              src={heroIllustration}
              alt="Boîte de médicament avec QR code et smartphone affichant une notice vidéo en français, wolof et anglais"
              width={1200}
              height={1008}
              className="mx-auto w-full max-w-xl"
            />
          </div>
        </div>
      </section>

      {/* COMMENT ÇA MARCHE */}
      <section className="container-page py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-extrabold md:text-4xl">Comment ça marche</h2>
          <p className="mt-4 text-muted-foreground">
            Quatre étapes, aucune application à installer.
          </p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <Card key={s.n} className="relative overflow-hidden border-border shadow-soft">
              <CardContent className="p-6">
                <span className="font-display text-4xl font-extrabold text-primary/15">{s.n}</span>
                <div className="mt-2 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* POURQUOI */}
      <section className="border-y border-border bg-surface">
        <div className="container-page py-20">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold md:text-4xl">Pourquoi ce projet</h2>
            <p className="mt-4 text-muted-foreground">
              Une réponse concrète aux barrières d'accès à l'information médicamenteuse.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-lift"
              >
                <div className="flex size-11 items-center justify-center rounded-xl bg-accent/12 text-accent">
                  <b.icon className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LANGUES */}
      <section className="container-page py-20">
        <div className="bg-deep overflow-hidden rounded-3xl px-6 py-14 text-primary-foreground md:px-14">
          <h2 className="max-w-xl text-3xl font-extrabold md:text-4xl">
            Votre langue. Votre compréhension.
          </h2>
          <p className="mt-4 max-w-xl text-primary-foreground/80">
            La plateforme démarre avec trois langues. D'autres langues pourront être ajoutées
            ultérieurement. Les vidéos et traductions sont des contenus fournis et validés par les
            professionnels autorisés.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {LANGUAGES.map((l) => (
              <div
                key={l.code}
                className="rounded-2xl border border-primary-foreground/15 bg-primary-foreground/10 p-5 backdrop-blur"
              >
                <span className="text-2xl" aria-hidden>
                  {l.flag}
                </span>
                <p className="mt-3 font-display text-lg font-bold">{l.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CRÉATEUR */}
      <section className="container-page pb-20">
        <div className="grid items-center gap-10 rounded-3xl border border-border bg-card p-8 shadow-soft md:grid-cols-[280px_1fr] md:p-12">
          <img
            src={founderPhoto.url}
            alt="Portrait de Mamadou Mbacke NIANE, pharmacien et initiateur du projet SPIS"
            width={979}
            height={1000}
            className="aspect-square w-full rounded-2xl border border-border object-cover shadow-soft"
          />
          <div>
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              À propos du créateur
            </span>
            <h2 className="mt-3 text-3xl font-extrabold">Mamadou Mbacke NIANE</h2>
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

      {/* CTA PRO */}
      <section className="container-page pb-20">
        <div className="rounded-3xl border border-border bg-surface p-8 md:p-12">
          <h2 className="text-3xl font-extrabold">Vous êtes un laboratoire ou un distributeur ?</h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            Centralisez vos informations médicamenteuses, gérez vos contenus multilingues et générez
            automatiquement les QR codes associés à vos médicaments.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/professionnels">Créer un compte professionnel</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/professionnels">Se connecter</Link>
            </Button>
          </div>
          <div className="mt-8 max-w-3xl">
            <Disclaimer />
          </div>
        </div>
      </section>
    </>
  );
}
