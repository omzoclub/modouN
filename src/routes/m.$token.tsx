import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AlertTriangle, ChevronLeft, Pill, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { NoticeVideoPlayer } from "@/components/notice/NoticeVideoPlayer";
import { Button } from "@/components/ui/button";
import { LANGUAGES, findDemoMedicine, type LangCode } from "@/lib/demo-data";

export const Route = createFileRoute("/m/$token")({
  loader: ({ params }) => {
    const medicine = findDemoMedicine(params.token);
    if (!medicine) throw notFound();
    return { medicine };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Notice introuvable — NoticeMed" }, { name: "robots", content: "noindex" }],
      };
    }
    const { medicine } = loaderData;
    return {
      meta: [
        { title: `${medicine.name} — Notice numérique | NoticeMed` },
        {
          name: "description",
          content: `Notice numérique multilingue de ${medicine.name} (${medicine.dosage}) : vidéo explicative en français, wolof et anglais.`,
        },
        { property: "og:title", content: `${medicine.name} — Notice numérique` },
        {
          property: "og:description",
          content: "Consultez la notice en vidéo dans la langue de votre choix.",
        },
      ],
    };
  },
  notFoundComponent: NoticeNotFound,
  errorComponent: NoticeNotFound,
  component: PublicNoticePage,
});

function NoticeNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-5">
      <div className="max-w-sm text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </div>
        <h1 className="mt-6 text-2xl font-extrabold">Notice introuvable</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Le QR code utilisé semble invalide ou la notice n'est plus disponible.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Retour à l'accueil</Link>
        </Button>
      </div>
    </div>
  );
}

function PublicNoticePage() {
  const { medicine } = Route.useLoaderData();
  const [lang, setLang] = useState<LangCode | null>(null);

  const available = medicine.contents.map((c) => c.language);
  const content = medicine.contents.find((c) => c.language === lang);

  return (
    <div className="min-h-screen bg-surface pb-16">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4 text-primary" />
            Notice<span className="text-primary">Med</span>
          </Link>
          <span className="text-xs text-muted-foreground">Version {medicine.version}</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5">
        {/* Identité du médicament */}
        <section className="animate-fade-up pt-8">
          <div className="flex aspect-[4/3] items-center justify-center rounded-3xl border border-border bg-card shadow-soft">
            <Pill className="size-14 text-primary/25" />
          </div>
          <h1 className="mt-6 text-3xl font-extrabold">{medicine.name}</h1>
          <p className="mt-1 text-muted-foreground">
            {medicine.genericName} · {medicine.dosage} · {medicine.form}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {medicine.presentation} — Réf. {medicine.reference}
          </p>
        </section>

        {/* Choix de la langue */}
        <section className="mt-8">
          <h2 className="text-lg font-bold">Choisissez votre langue</h2>
          <div className="mt-4 grid gap-3">
            {LANGUAGES.map((l) => {
              const isActive = lang === l.code;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  aria-pressed={isActive}
                  className={`flex items-center justify-between rounded-2xl border px-5 py-4 text-left transition-all ${
                    isActive
                      ? "border-primary bg-primary/5 shadow-soft"
                      : "border-border bg-card hover:border-primary/40 hover:shadow-soft"
                  }`}
                >
                  <span className="flex items-center gap-3 font-semibold">
                    <span className="text-xl" aria-hidden>
                      {l.flag}
                    </span>
                    {l.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {available.includes(l.code) ? "Disponible" : "Non disponible"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Contenu de la langue sélectionnée */}
        {lang ? (
          <section className="animate-fade-up mt-10">
            {content?.videoUrl ? (
              <>
                <h2 className="text-lg font-bold">Notice vidéo</h2>
                <div className="mt-4">
                  {/* Une seule vidéo est chargée : celle de la langue sélectionnée. */}
                  <NoticeVideoPlayer src={content.videoUrl} />
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-6">
                <p className="font-semibold">
                  Cette notice n'est pas encore disponible dans cette langue.
                </p>
                <p className="mt-2 text-sm text-muted-foreground">Langues disponibles :</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {LANGUAGES.filter((l) => available.includes(l.code)).map((l) => (
                    <Button key={l.code} variant="outline" size="sm" onClick={() => setLang(l.code)}>
                      {l.flag} {l.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {content ? (
              <div className="mt-8">
                <h2 className="text-lg font-bold">Informations essentielles</h2>
                <dl className="mt-4 space-y-4">
                  {(
                    [
                      ["Description", content.description],
                      ["Indications", content.indications],
                      ["Mode d'utilisation", content.usage],
                      ["Posologie", content.posology],
                      ["Contre-indications", content.contraindications],
                      ["Précautions", content.precautions],
                      ["Effets indésirables", content.sideEffects],
                      ["Conservation", content.storage],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-border bg-card p-5">
                      <dt className="text-sm font-bold">{label}</dt>
                      <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </section>
        ) : null}

        <div className="mt-10 flex gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" />
          <p>
            ⚠️ Cette information ne remplace pas l'avis d'un professionnel de santé. Contenus de
            démonstration : les contenus publiés doivent être vérifiés et validés conformément au
            processus réglementaire applicable.
          </p>
        </div>

        <div className="mt-8">
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ChevronLeft className="size-4" /> Retour à l'accueil
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
