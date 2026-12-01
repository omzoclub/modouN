import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu } from "lucide-react";
import { useEffect, useState } from "react";

import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/fonctionnement", label: "Comment ça marche" },
  { to: "/exemple", label: "Voir un exemple" },
  { to: "/professionnels", label: "Laboratoires" },
  { to: "/projet", label: "Le projet" },
  { to: "/faq", label: "FAQ" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) =>
      setSignedIn(!!session),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  const cta = signedIn
    ? { to: "/dashboard" as const, label: "Mon espace" }
    : { to: "/auth" as const, label: "Espace laboratoire" };

  return (
    <header className="on-night sticky top-0 z-50 border-b border-white/10 bg-night/90 text-on-night backdrop-blur-xl">
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
        <Link to="/" aria-label="SPIS, accueil" className="rounded-lg">
          <Logo />
        </Link>

        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.06] p-1">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="block rounded-full px-4 py-2 text-[0.95rem] text-on-night-muted transition-colors hover:text-on-night"
                  activeProps={{ className: "bg-white/[0.12] !text-on-night" }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden lg:block">
          <Button asChild className="rounded-full bg-white text-night hover:bg-white/90">
            <Link to={cta.to}>
              {cta.label} <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Ouvrir le menu"
              className="text-on-night hover:bg-white/10 hover:text-on-night"
            >
              <Menu className="!size-6" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className="w-[86vw] max-w-sm border-white/10 bg-night p-6 text-on-night"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <nav aria-label="Navigation principale" className="mt-10">
              <ul className="flex flex-col gap-1">
                {[
                  { to: "/" as const, label: "Accueil" },
                  ...NAV,
                  { to: "/contact" as const, label: "Contact" },
                ].map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={() => setOpen(false)}
                      activeOptions={{ exact: item.to === "/" }}
                      className="block rounded-xl px-3 py-3 text-lg text-on-night-muted hover:bg-white/10 hover:text-on-night"
                      activeProps={{ className: "bg-white/10 !text-on-night" }}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <Button
              asChild
              variant="mint"
              size="lg"
              className="mt-6 w-full"
              onClick={() => setOpen(false)}
            >
              <Link to={cta.to}>{cta.label}</Link>
            </Button>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
