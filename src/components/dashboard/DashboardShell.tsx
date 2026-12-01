import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  ClipboardCheck,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAccess } from "@/hooks/useAccess";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/medicaments", label: "Médicaments", icon: Pill, exact: false },
  { to: "/dashboard/statistiques", label: "Statistiques", icon: BarChart3, exact: true },
] as const;

const ACCOUNTS_NAV = [
  { to: "/dashboard/utilisateurs", label: "Utilisateurs", icon: Users, exact: true },
] as const;

const ADMIN_ONLY_NAV = [
  { to: "/dashboard/validation", label: "Validation", icon: ClipboardCheck, exact: true },
  { to: "/dashboard/journal", label: "Journal", icon: History, exact: true },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const access = useAccess();
  const items = [
    ...NAV,
    ...(access.data?.canManageAccounts ? ACCOUNTS_NAV : []),
    ...(access.data?.isAdmin && access.data.status === "actif" ? ADMIN_ONLY_NAV : []),
  ];
  return (
    <nav aria-label="Espace professionnel">
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              onClick={onNavigate}
              activeOptions={{ exact: item.exact }}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] text-sidebar-foreground transition-colors hover:bg-white/[0.06] hover:text-white"
              activeProps={{ className: "bg-mint/[0.12] !text-white font-semibold" }}
            >
              <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function AccountCard({ onSignOut }: { onSignOut: () => void }) {
  const access = useAccess();
  const profile = access.data?.profile;
  const name = profile?.organization || profile?.full_name || "Mon compte";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const role = access.data?.isAdmin
    ? "Administrateur"
    : access.data?.isEditor
      ? "Éditeur"
      : access.data?.status === "actif"
        ? "Compte vérifié"
        : "En attente de validation";
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white"
        >
          {initials || "?"}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-semibold text-white">{name}</span>
          <span className="block text-xs text-sidebar-foreground">{role}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-2 flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-sm text-sidebar-foreground hover:bg-white/[0.06] hover:text-white"
      >
        <LogOut className="size-4" aria-hidden="true" /> Se déconnecter
      </button>
    </div>
  );
}

export function DashboardShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen bg-[#eef2ef]">
      <aside
        aria-label="Menu de l'espace professionnel"
        className="on-night sticky top-0 hidden h-screen w-64 shrink-0 p-3 lg:block"
      >
        <div className="relative flex h-full flex-col gap-7 overflow-hidden rounded-3xl bg-night px-3.5 py-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(22_160_107/0.35),transparent)]"
          />
          <Link
            to="/"
            aria-label="SPIS, accueil du site"
            className="relative rounded-lg px-1.5 text-white"
          >
            <Logo />
          </Link>
          <div className="relative flex-1">
            <NavLinks />
          </div>
          <div className="relative">
            <AccountCard onSignOut={() => void handleSignOut()} />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="on-night sticky top-0 z-40 flex h-16 items-center justify-between bg-night px-4 text-white lg:hidden">
          <Link to="/" aria-label="SPIS, accueil du site" className="rounded-lg">
            <Logo />
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Ouvrir le menu"
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <Menu className="!size-6" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="on-night flex w-72 flex-col gap-6 border-white/10 bg-night p-4 text-white"
            >
              <SheetTitle className="sr-only">Menu de l'espace professionnel</SheetTitle>
              <div className="mt-10 flex-1">
                <NavLinks onNavigate={() => setOpen(false)} />
              </div>
              <AccountCard onSignOut={() => void handleSignOut()} />
            </SheetContent>
          </Sheet>
        </header>

        <main id="contenu" tabIndex={-1} className="flex-1 px-4 py-6 outline-none md:px-8 md:py-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-serif text-4xl font-normal leading-tight tracking-tight md:text-[2.75rem]">
                {title}
              </h1>
              {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
            </div>
            {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
