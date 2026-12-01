import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useRef } from "react";

import { LogoMark } from "@/components/brand/Logo";
import { NoticeView, type NoticeContent } from "@/components/notice/NoticeView";
import { Button } from "@/components/ui/button";
import { getPublicNotice, recordScan } from "@/lib/public-notice.functions";
import type { LangCode } from "@/lib/notice-shared";

export const Route = createFileRoute("/m/$token")({
  loader: async ({ params }) => {
    const result = await getPublicNotice({ data: { token: params.token } });
    if (!result) throw notFound();
    return result;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Notice introuvable — SPIS" }, { name: "robots", content: "noindex" }],
      };
    }
    const { medicine } = loaderData;
    return {
      meta: [
        { title: `${medicine.name} — Notice numérique | SPIS` },
        {
          name: "description",
          content: `Notice de ${medicine.name}${medicine.dosage ? ` (${medicine.dosage})` : ""} validée par un pharmacien : à écouter, regarder ou lire en français, wolof ou anglais.`,
        },
        { property: "og:title", content: `${medicine.name} — Notice numérique` },
        {
          property: "og:description",
          content: "Écoutez, regardez ou lisez la notice dans votre langue.",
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
    <main
      id="contenu"
      tabIndex={-1}
      className="on-night flex min-h-screen items-center justify-center bg-night-glow px-5 text-on-night"
    >
      <div className="max-w-sm text-center">
        <LogoMark className="mx-auto size-12" />
        <h1 className="mt-6 font-serif text-4xl font-normal">Notice introuvable</h1>
        <p className="mt-3 text-on-night-muted">
          Le code scanné ne correspond à aucune notice publiée. Vérifiez le code imprimé sous le QR
          code, ou demandez conseil à votre pharmacien.
        </p>
        <Button asChild variant="mint" size="lg" className="mt-8">
          <Link to="/">Saisir un autre code</Link>
        </Button>
      </div>
    </main>
  );
}

function PublicNoticePage() {
  const { medicine, notices, imageUrl } = Route.useLoaderData();
  const record = useServerFn(recordScan);
  const recorded = useRef(false);

  const onLanguageChange = useCallback(
    (lang: LangCode) => {
      // One scan per page view, in the language the patient actually reads.
      if (recorded.current) return;
      recorded.current = true;
      void record({ data: { medicineId: medicine.id, language: lang } }).catch(() => {});
    },
    [medicine.id, record],
  );

  return (
    <main id="contenu" tabIndex={-1} className="min-h-screen bg-surface outline-none">
      <NoticeView
        medicine={medicine}
        notices={notices as NoticeContent[]}
        imageUrl={imageUrl}
        onLanguageChange={onLanguageChange}
      />
      <nav aria-label="Liens SPIS" className="bg-surface px-5 pb-10 text-center text-sm">
        <Link to="/" className="font-semibold text-primary underline underline-offset-4">
          Découvrir SPIS
        </Link>
      </nav>
    </main>
  );
}
