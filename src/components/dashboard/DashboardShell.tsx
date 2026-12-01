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
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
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
    <nav className="flex flex-col gap-1">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          activeOptions={{ exact: item.exact }}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          activeProps={{ className: "bg-primary/10 text-primary" }}
        >
          <item.icon className="size-4" />
          {item.label}
        </Link>
      ))}
    </nav>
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
    <div className="flex min-h-screen bg-surface">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-background p-5 lg:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="bg-deep flex size-9 items-center justify-center rounded-xl text-primary-foreground">
            <ShieldCheck className="size-5" />
          </span>
          <span className="font-display text-base font-extrabold">
            SP<span className="text-primary">IS</span>
          </span>
        </Link>
        <div className="mt-8 flex-1">
          <NavLinks />
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="justify-start"
          onClick={() => void handleSignOut()}
        >
          <LogOut className="size-4" /> Se déconnecter
        </Button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-lg">
          <div className="flex h-16 items-center gap-3 px-5 lg:px-8">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="outline" size="icon" aria-label="Ouvrir le menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-5">
                <div className="mt-8">
                  <NavLinks onNavigate={() => setOpen(false)} />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-6 w-full justify-start"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut className="size-4" /> Se déconnecter
                </Button>
              </SheetContent>
            </Sheet>
            <div className="min-w-0 flex-1">
              <h1 className="font-display truncate text-lg font-extrabold">{title}</h1>
              {description ? (
                <p className="truncate text-xs text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {actions}
          </div>
        </header>
        <main className="flex-1 px-5 py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
