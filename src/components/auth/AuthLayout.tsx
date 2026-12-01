import { Link } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck } from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/Logo";

/** Split screen for sign-in pages: brand panel (large screens) + form. */
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[1fr_1.05fr]">
      <aside className="on-night relative hidden overflow-hidden bg-night-glow p-12 text-on-night lg:flex lg:flex-col">
        <div aria-hidden="true" className="grid-lines pointer-events-none absolute inset-0" />
        <Link to="/" aria-label="SPIS, accueil" className="relative self-start rounded-lg">
          <Logo />
        </Link>
        <div className="relative mt-auto max-w-lg">
          <p className="font-serif text-6xl leading-[0.98]">
            Vos notices, <em className="text-mint">validées</em> et comprises.
          </p>
          <ul className="mt-10 space-y-3 text-on-night-muted">
            {[
              "Rédaction en français, wolof et anglais",
              "Validation par un pharmacien avant publication",
              "Un QR code permanent, des notices toujours à jour",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <BadgeCheck className="size-5 shrink-0 text-mint" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main id="contenu" tabIndex={-1} className="flex flex-col px-5 py-8 outline-none md:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="SPIS, accueil" className="rounded-lg lg:hidden">
            <Logo />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Retour au site
          </Link>
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="font-serif text-5xl font-normal leading-none tracking-tight">{title}</h1>
          {subtitle ? <p className="mt-3 text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
