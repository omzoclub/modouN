import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3, Plus } from "lucide-react";

import { PendingAccountNotice } from "@/components/dashboard/AccountGate";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { getDashboardSummary } from "@/lib/medicines.functions";
import { type MedicineStatus } from "@/lib/notice-shared";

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

  const submitted = medicines.filter((m) => m.status === "soumis").length;
  const drafts = medicines.filter((m) => m.status === "brouillon").length;
  const scansByLang = (["wo", "fr", "en"] as const).map((code) => ({
    code,
    count: (data?.scans ?? []).filter((x) => x.language === code).length,
  }));
  const wolofShare = scans > 0 ? Math.round(((scansByLang[0]?.count ?? 0) / scans) * 100) : 0;
  const firstName = data?.profile?.full_name?.split(" ")[0];

  return (
    <DashboardShell
      title={`Bonjour${firstName ? `, ${firstName}` : ""}`}
      description={data?.profile?.organization || "Espace professionnel"}
      actions={
        canManage ? (
          <Button asChild variant="night">
            <Link to="/dashboard/medicaments/nouveau">
              <Plus aria-hidden="true" /> Nouveau médicament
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

      <section aria-label="Indicateurs" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="on-night relative overflow-hidden rounded-3xl bg-night p-5 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-[radial-gradient(closest-side,rgb(22_160_107/0.5),transparent)]"
          />
          <p className="relative text-sm text-on-night-muted">Consultations par QR code</p>
          {isPending ? (
            <Skeleton className="relative mt-3 h-11 w-24 bg-white/10" />
          ) : (
            <p className="relative mt-1 font-serif text-5xl leading-none">
              {scans.toLocaleString("fr-FR")}
            </p>
          )}
          <p className="relative mt-3 text-xs text-mint">anonymes, toutes notices confondues</p>
        </div>
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <p className="text-sm text-muted-foreground">Lectures en wolof</p>
          <p className="mt-1 font-serif text-5xl leading-none">
            {isPending ? "—" : `${wolofShare} %`}
          </p>
          <div aria-hidden="true" className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-muted">
            {scansByLang.map((l, i) => (
              <span
                key={l.code}
                style={{ width: scans ? `${(l.count / scans) * 100}%` : "0%" }}
                className={["bg-primary", "bg-[#7fc9a4]", "bg-[#c9d8d0]"][i]}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Wolof {scansByLang[0]?.count ?? 0} · Français {scansByLang[1]?.count ?? 0} · English{" "}
            {scansByLang[2]?.count ?? 0}
          </p>
        </div>
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <p className="text-sm text-muted-foreground">Notices publiées</p>
          <p className="mt-1 font-serif text-5xl leading-none">
            {isPending ? "—" : published}
            <span className="font-sans text-xl text-muted-foreground"> / {medicines.length}</span>
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            {drafts} brouillon{drafts > 1 ? "s" : ""} · {languages} langue{languages > 1 ? "s" : ""}{" "}
            couverte
            {languages > 1 ? "s" : ""}
          </p>
        </div>
        <div
          className={
            submitted > 0 ? "rounded-3xl bg-amber-soft p-5" : "rounded-3xl bg-card p-5 shadow-soft"
          }
        >
          <p className={submitted > 0 ? "text-sm text-amber-ink" : "text-sm text-muted-foreground"}>
            En validation
          </p>
          <p className="mt-1 font-serif text-5xl leading-none">{isPending ? "—" : submitted}</p>
          <p
            className={
              submitted > 0 ? "mt-3 text-xs text-amber-ink" : "mt-3 text-xs text-muted-foreground"
            }
          >
            chez le pharmacien validateur
          </p>
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-card shadow-soft">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold">Activité récente</h2>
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
                <StatusBadge status={m.status as MedicineStatus} className="shrink-0" />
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
