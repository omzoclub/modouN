import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/brand/Logo";

const GROUPS = [
  {
    title: "Plateforme",
    links: [
      { to: "/fonctionnement", label: "Comment ça marche" },
      { to: "/exemple", label: "Exemple de notice" },
      { to: "/professionnels", label: "Laboratoires" },
      { to: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "SPIS",
    links: [
      { to: "/projet", label: "Le projet" },
      { to: "/a-propos", label: "À propos" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Légal",
    links: [
      { to: "/confidentialite", label: "Confidentialité" },
      { to: "/conditions", label: "Conditions d'utilisation" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="on-night bg-night text-on-night-muted">
      <div className="container-page pt-20 pb-10">
        <p className="max-w-4xl font-serif text-5xl leading-none text-on-night md:text-7xl">
          Une notice claire, <em className="text-mint">pour tous.</em>
        </p>
        <div className="mt-14 grid gap-10 border-t border-white/10 pt-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo className="text-on-night" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              Smart Patient Information System : la notice des médicaments, validée par un
              pharmacien, en français, en wolof et en anglais.
            </p>
            <p className="mt-3 text-sm">Projet initié par Mamadou Mbacke NIANE, pharmacien.</p>
          </div>
          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-semibold text-on-night">{group.title}</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {group.links.map((l) => (
                  <li key={l.to}>
                    <Link
                      to={l.to}
                      className="underline-offset-4 hover:text-on-night hover:underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} SPIS. Tous droits réservés.</p>
          <p>Ces informations ne remplacent pas l'avis d'un professionnel de santé.</p>
        </div>
      </div>
    </footer>
  );
}
