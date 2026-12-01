import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { listAuditLog } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/dashboard/journal")({
  head: () => ({
    meta: [{ title: "Journal d'administration | SPIS" }, { name: "robots", content: "noindex" }],
  }),
  component: AuditLogPage,
});

const ACTION_LABEL: Record<string, string> = {
  account_status: "Statut de compte",
  role_granted: "Rôle attribué",
  role_revoked: "Rôle retiré",
  medicine_published: "Notice publiée",
  medicine_rejected: "Correction demandée",
};

const STATUS_LABEL: Record<string, string> = {
  en_attente: "en attente",
  actif: "actif",
  suspendu: "suspendu",
};

function describe(action: string, details: unknown) {
  const d = (details ?? {}) as Record<string, string | undefined>;
  if (action === "account_status")
    return `${STATUS_LABEL[d["from"] ?? ""] ?? d["from"]} → ${STATUS_LABEL[d["to"] ?? ""] ?? d["to"]}`;
  if (action === "role_granted" || action === "role_revoked") return d["role"] ?? "";
  if (action === "medicine_published") return `version ${d["version"] ?? ""}`;
  if (action === "medicine_rejected") return d["note"] ?? "";
  return "";
}

function AuditLogPage() {
  const access = useAccess();
  const isAdmin = access.data?.isAdmin === true;
  const fetchLog = useServerFn(listAuditLog);
  const { data, isPending } = useQuery({
    queryKey: ["audit-log"],
    queryFn: () => fetchLog(),
    enabled: isAdmin,
  });

  if (!access.isPending && !isAdmin) {
    return (
      <DashboardShell title="Journal">
        <p className="text-sm text-muted-foreground">
          Cette page est réservée aux administrateurs.
        </p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Journal d'administration"
      description="Les 200 dernières actions sur les comptes et les publications"
    >
      {isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-soft">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-3 py-3 font-medium">Par</th>
                <th className="px-3 py-3 font-medium">Action</th>
                <th className="px-3 py-3 font-medium">Cible</th>
                <th className="px-5 py-3 font-medium">Détail</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                    Aucune action enregistrée.
                  </td>
                </tr>
              ) : (
                (data ?? []).map((e) => (
                  <tr key={e.id} className="border-t border-border">
                    <td className="px-5 py-3 whitespace-nowrap text-muted-foreground">
                      {new Date(e.created_at).toLocaleString("fr-FR")}
                    </td>
                    <td className="px-3 py-3">{e.actor}</td>
                    <td className="px-3 py-3 font-medium">{ACTION_LABEL[e.action] ?? e.action}</td>
                    <td className="px-3 py-3">{e.targetUser ?? e.targetMedicine ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {describe(e.action, e.details)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
