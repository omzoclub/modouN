import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, QrCode, ScanLine } from "lucide-react";
import { useState } from "react";

import { PendingAccountNotice } from "@/components/dashboard/AccountGate";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { listMedicines } from "@/lib/medicines.functions";
import { STATUS_LABEL, type MedicineStatus } from "@/lib/notice-shared";

export const Route = createFileRoute("/_authenticated/dashboard/medicaments/")({
  head: () => ({
    meta: [
      { title: "Mes médicaments — Espace professionnel | SPIS" },
      {
        name: "description",
        content: "Gérez vos fiches médicaments, leurs notices multilingues et leurs QR codes.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MedicinesPage,
});

const STATUS_CLASS: Record<MedicineStatus, string> = {
  brouillon: "bg-muted text-muted-foreground",
  soumis: "bg-warning/15 text-warning-foreground",
  publie: "bg-secondary/15 text-secondary",
};

function MedicinesPage() {
  const access = useAccess();
  const canManage = access.data?.canManageMedicines ?? false;
  const fetchMedicines = useServerFn(listMedicines);
  const [search, setSearch] = useState("");
  const { data, isPending } = useQuery({
    queryKey: ["medicines"],
    queryFn: () => fetchMedicines(),
  });

  const rows = (data ?? []).filter((m) =>
    `${m.name} ${m.generic_name} ${m.token} ${m.reference}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <DashboardShell
      title="Médicaments"
      description="Fiches, notices multilingues et QR codes"
      actions={
        canManage ? (
          <Button asChild size="sm">
            <Link to="/dashboard/medicaments/nouveau">
              <Plus className="size-4" /> Nouveau
            </Link>
          </Button>
        ) : null
      }
    >
      {!access.isPending && !canManage ? (
        <div className="mb-6">
          <PendingAccountNotice status={access.data?.status ?? "en_attente"} />
        </div>
      ) : null}

      <Input
        placeholder="Rechercher un médicament, un code QR ou une référence…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-md"
      />

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        {isPending ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-2/3" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <QrCode className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-4 font-semibold">Aucun médicament</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Créez une fiche pour générer automatiquement son QR code.
            </p>
            <Button asChild className="mt-6" size="sm">
              <Link to="/dashboard/medicaments/nouveau">Créer un médicament</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <Link
                    to="/dashboard/medicaments/$id"
                    params={{ id: m.id }}
                    className="font-semibold hover:text-primary"
                  >
                    {m.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {m.generic_name || "—"} · {m.dosage || "—"} · Réf. {m.reference || "—"}
                  </p>
                </div>
                <span className="rounded-lg bg-muted px-2.5 py-1 font-mono text-xs">{m.token}</span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ScanLine className="size-3.5" /> {m.scanCount}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASS[m.status as MedicineStatus]}`}
                >
                  {STATUS_LABEL[m.status as MedicineStatus]}
                </span>
                <Button asChild variant="outline" size="sm">
                  <Link to="/dashboard/medicaments/$id" params={{ id: m.id }}>
                    Gérer
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardShell>
  );
}
