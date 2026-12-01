import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, QrCode } from "lucide-react";
import { useState } from "react";

import { PendingAccountNotice } from "@/components/dashboard/AccountGate";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { LanguageChips, StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { listMedicines } from "@/lib/medicines.functions";
import { type MedicineStatus } from "@/lib/notice-shared";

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
          <Button asChild variant="night">
            <Link to="/dashboard/medicaments/nouveau">
              <Plus aria-hidden="true" /> Nouveau médicament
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

      <div className="max-w-md">
        <label htmlFor="medicine-search" className="sr-only">
          Rechercher un médicament
        </label>
        <Input
          id="medicine-search"
          type="search"
          placeholder="Rechercher un nom, un code QR ou une référence…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="mt-5 overflow-hidden rounded-3xl bg-card shadow-soft">
        {isPending ? (
          <div className="space-y-3 p-5" aria-busy="true" aria-label="Chargement des médicaments">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-2/3" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <QrCode className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-4 font-semibold">{search ? "Aucun résultat" : "Aucun médicament"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {search
                ? "Essayez un autre nom ou un autre code."
                : "Créez une fiche : son QR code est généré automatiquement."}
            </p>
            {canManage && !search ? (
              <Button asChild className="mt-6">
                <Link to="/dashboard/medicaments/nouveau">Créer un médicament</Link>
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <caption className="sr-only">
                Vos médicaments, leurs langues, leur statut et leurs consultations
              </caption>
              <thead className="bg-surface text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Médicament
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Code
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Langues
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    Statut
                  </th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">
                    Consultations
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Mise à jour
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr
                    key={m.id}
                    className="border-t border-border transition-colors hover:bg-surface/70"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        to="/dashboard/medicaments/$id"
                        params={{ id: m.id }}
                        className="font-semibold underline-offset-4 hover:text-primary hover:underline"
                      >
                        {m.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {[m.generic_name, m.dosage, m.form].filter(Boolean).join(" · ") || "—"}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 font-mono text-[13px] tracking-[0.06em]">
                      {m.token}
                    </td>
                    <td className="px-3 py-3.5">
                      <LanguageChips present={m.languages} />
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusBadge status={m.status as MedicineStatus} />
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums">{m.scanCount}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {new Date(m.updated_at).toLocaleDateString("fr-FR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
