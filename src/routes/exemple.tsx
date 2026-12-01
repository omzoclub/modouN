import { createFileRoute, Link } from "@tanstack/react-router";

import { NoticeView } from "@/components/notice/NoticeView";
import { DEMO_MEDICINE, DEMO_NOTICES } from "@/lib/demo-data";

export const Route = createFileRoute("/exemple")({
  head: () => ({
    meta: [
      { title: "Exemple de notice (fictive) — SPIS" },
      {
        name: "description",
        content:
          "Découvrez à quoi ressemble une notice SPIS sur téléphone, avec un médicament fictif.",
      },
    ],
  }),
  component: ExamplePage,
});

function ExamplePage() {
  return (
    <main id="contenu" tabIndex={-1} className="min-h-screen bg-surface outline-none">
      <p
        role="note"
        className="sticky top-0 z-10 bg-amber-soft px-4 py-2.5 text-center text-sm font-semibold text-amber-ink"
      >
        Exemple fictif — médicament et posologie inventés, ne pas suivre.
      </p>
      <NoticeView
        medicine={DEMO_MEDICINE}
        notices={DEMO_NOTICES}
        imageUrl={null}
        verified={false}
      />
      <nav aria-label="Liens SPIS" className="px-5 pb-10 text-center text-sm">
        <Link to="/" className="font-semibold text-primary underline underline-offset-4">
          Retour à l'accueil
        </Link>
      </nav>
    </main>
  );
}
