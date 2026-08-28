import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3, FileText, Languages, Pill, Plus, ScanLine } from "lucide-react";

import { PendingAccountNotice } from "@/components/dashboard/AccountGate";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { getDashboardSummary } from "@/lib/medicines.functions";
import { STATUS_LABEL, type MedicineStatus } from "@/lib/notice-shared";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({
    meta: [
      { title: "Vue d'ensemble — Espace professionnel | SPIS" },
      {
        name: "description",
        content:
          "Suivez vos médicaments, notices multilingues, QR codes et consultations depuis votre tableau de bord SPIS.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardHome,
});

function DashboardHome() {
  const access = useAccess();
  const canManage = access.data?.canManageMedicines ?? false;
  const fetchSummary = useServerFn(getDashboardSummary);
  const { data, isPending } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => fetchSummary(),
  });

  const medicines = data?.medicines ?? [];
  const published = medicines.filter((m) => m.status === "publie").length;
  const languages = new Set((data?.notices ?? []).map((n) => n.language)).size;
  const scans = data?.scans.length ?? 0;

  const stats = [
    { label: "Médicaments", value: medicines.length, icon: Pill },
    { label: "Notices publiées", value: published, icon: FileText },
    { label: "Langues couvertes", value: languages, icon: Languages },
    { label: "Consultations QR", value: scans, icon: ScanLine },
  ];

  return (
    <DashboardShell
      title={`Bonjour${data?.profile?.full_name ? `, ${data.profile.full_name}` : ""}`}
      description={data?.profile?.organization || "Espace professionnel"}
      actions={
        canManage ? (
          <Button asChild size="sm">
            <Link to="/dashboard/medicaments/nouveau">
              <Plus className="size-4" /> Nouveau médicament
            </Link>
          </Button>
        ) : null
      }
    >
      {!access.isPending && !canManage ? (
        <div className="mb-8">
          <PendingAccountNotice status={access.data?.status ?? "en_attente"} />
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <stat.icon className="size-4 text-primary" />
            </div>
            {isPending ? (
              <Skeleton className="mt-3 h-9 w-16" />
            ) : (
              <p className="font-display mt-2 text-3xl font-extrabold">{stat.value}</p>
            )}
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-card shadow-soft">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-bold">Activité récente</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/dashboard/medicaments">Tout voir</Link>
          </Button>
        </div>
        <ul className="divide-y divide-border">
          {isPending ? (
            <li className="p-5">
              <Skeleton className="h-6 w-full" />
            </li>
          ) : medicines.length === 0 ? (
            <li className="p-8 text-center text-sm text-muted-foreground">
              Aucun médicament pour le moment. Créez votre première fiche pour générer un QR code.
            </li>
          ) : (
            medicines.slice(0, 6).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <Link
                    to="/dashboard/medicaments/$id"
                    params={{ id: m.id }}
                    className="truncate font-semibold hover:text-primary"
                  >
                    {m.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">Code QR : {m.token}</p>
                </div>
                <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  {STATUS_LABEL[m.status as MedicineStatus]}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild variant="outline" size="sm">
          <Link to="/dashboard/statistiques">
            <BarChart3 className="size-4" /> Voir les statistiques
          </Link>
        </Button>
      </div>
    </DashboardShell>
  );
}
