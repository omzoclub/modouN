import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="bg-deep flex size-9 items-center justify-center rounded-xl text-primary-foreground">
              <ShieldCheck className="size-5" />
            </span>
            <span className="font-display text-base font-extrabold">
              SP<span className="text-primary">IS</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            Smart Patient Information System — notices électroniques multilingues, une plateforme de
            diffusion numérique de l'information médicamenteuse validée.
          </p>
          <p className="mt-4 text-sm font-medium">
            Projet initié par Mamadou Mbacke NIANE, pharmacien.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Plateforme</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <Link to="/a-propos" className="hover:text-foreground">
                À propos
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-foreground">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/professionnels" className="hover:text-foreground">
                Professionnels
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-foreground">
                FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Légal</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <Link to="/confidentialite" className="hover:text-foreground">
                Confidentialité
              </Link>
            </li>
            <li>
              <Link to="/conditions" className="hover:text-foreground">
                Conditions d'utilisation
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} SPIS. Tous droits réservés.</p>
          <p>
            Les contenus médicaux publiés doivent être vérifiés et validés conformément au processus
            réglementaire applicable.
          </p>
        </div>
      </div>
    </footer>
  );
}
