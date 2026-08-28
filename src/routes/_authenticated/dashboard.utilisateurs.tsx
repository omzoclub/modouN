import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Pause, ShieldCheck, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { listAccounts, setAccountRole, setAccountStatus } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/dashboard/utilisateurs")({
  head: () => ({
    meta: [
      { title: "Utilisateurs — Administration | SPIS" },
      {
        name: "description",
        content:
          "Validez les comptes laboratoires, fabricants et distributeurs et attribuez leurs droits de publication.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UsersPage,
});

const STATUS_STYLE: Record<string, string> = {
  en_attente: "bg-warning/15 text-warning-foreground",
  actif: "bg-secondary/15 text-secondary",
  suspendu: "bg-destructive/10 text-destructive",
};

const STATUS_LABEL: Record<string, string> = {
  en_attente: "En attente",
  actif: "Actif",
  suspendu: "Suspendu",
};

function UsersPage() {
  const access = useAccess();
  const queryClient = useQueryClient();
  const fetchAccounts = useServerFn(listAccounts);
  const updateStatus = useServerFn(setAccountStatus);
  const updateRole = useServerFn(setAccountRole);
  const [search, setSearch] = useState("");

  const isAdmin = access.data?.isAdmin === true;
  const canManageAccounts = access.data?.canManageAccounts === true;

  const { data, isPending } = useQuery({
    queryKey: ["admin-accounts"],
    queryFn: () => fetchAccounts(),
    enabled: canManageAccounts,
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
    void queryClient.invalidateQueries({ queryKey: ["my-access"] });
  }

  const statusMutation = useMutation({
    mutationFn: (v: { userId: string; status: "en_attente" | "actif" | "suspendu" }) =>
      updateStatus({ data: v }),
    onSuccess: () => {
      toast.success("Statut du compte mis à jour");
      refresh();
    },
    onError: (error: Error) => toast.error("Action impossible", { description: error.message }),
  });

  const roleMutation = useMutation({
    mutationFn: (v: {
      userId: string;
      role: "admin" | "editeur" | "laboratoire";
      granted: boolean;
    }) =>
      updateRole({ data: v }),
    onSuccess: () => {
      toast.success("Attributions mises à jour");
      refresh();
    },
    onError: (error: Error) => toast.error("Action impossible", { description: error.message }),
  });

  if (access.isPending) {
    return (
      <DashboardShell title="Utilisateurs">
        <Skeleton className="h-40 w-full" />
      </DashboardShell>
    );
  }

  if (!canManageAccounts) {
    return (
      <DashboardShell title="Utilisateurs" description="Administration">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
          <ShieldCheck className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-4 font-semibold">Espace réservé à l'administration</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Seuls les administrateurs et les éditeurs SPIS peuvent valider les comptes et attribuer
            les droits.
          </p>
        </div>
      </DashboardShell>
    );
  }

  const rows = (data ?? []).filter((u) =>
    `${u.full_name} ${u.organization} ${u.email} ${u.entity_type}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <DashboardShell
      title="Utilisateurs"
      description="Validation des comptes et attribution des droits"
    >
      <Input
        placeholder="Rechercher un compte, un e-mail ou un organisme…"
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
            <Users className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-4 font-semibold">Aucun compte</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((u) => {
              const busy = statusMutation.isPending || roleMutation.isPending;
              const isLab = u.roles.includes("laboratoire");
              const isEditorAccount = u.roles.includes("editeur");
              const isAdminAccount = u.roles.includes("admin");
              const locked = !isAdmin && (isEditorAccount || isAdminAccount);
              return (
                <li key={u.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {u.full_name || u.email || "Compte sans nom"}
                      {u.isSelf ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">(vous)</span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {u.email || "—"} · {u.organization || "Organisme non renseigné"} ·{" "}
                      {u.entity_type} · {u.medicineCount} médicament(s)
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      STATUS_STYLE[u.account_status] ?? "bg-muted"
                    }`}
                  >
                    {STATUS_LABEL[u.account_status] ?? u.account_status}
                  </span>

                  <span className="rounded-lg bg-muted px-2.5 py-1 text-xs">
                    {u.roles.length > 0 ? u.roles.join(", ") : "aucune attribution"}
                  </span>

                  {u.isSelf ? null : locked ? (
                    <span className="text-xs text-muted-foreground">
                      Compte privilégié — administrateur requis
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {u.account_status === "actif" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            statusMutation.mutate({ userId: u.id, status: "suspendu" })
                          }
                        >
                          <Pause className="size-4" /> Suspendre
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => statusMutation.mutate({ userId: u.id, status: "actif" })}
                        >
                          <Check className="size-4" /> Activer
                        </Button>
                      )}
                      <Button
                        variant={isLab ? "outline" : "secondary"}
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          roleMutation.mutate({
                            userId: u.id,
                            role: "laboratoire",
                            granted: !isLab,
                          })
                        }
                      >
                        {isLab ? "Retirer laboratoire" : "Attribuer laboratoire"}
                      </Button>
                      {isAdmin ? (
                        <>
                          <Button
                            variant={isEditorAccount ? "outline" : "secondary"}
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              roleMutation.mutate({
                                userId: u.id,
                                role: "editeur",
                                granted: !isEditorAccount,
                              })
                            }
                          >
                            {isEditorAccount ? "Retirer éditeur" : "Attribuer éditeur"}
                          </Button>
                          <Button
                            variant={isAdminAccount ? "outline" : "secondary"}
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              roleMutation.mutate({
                                userId: u.id,
                                role: "admin",
                                granted: !isAdminAccount,
                              })
                            }
                          >
                            {isAdminAccount ? "Retirer admin" : "Attribuer admin"}
                          </Button>
                        </>
                      ) : null}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        Un compte doit être <strong>actif</strong> et disposer de l'attribution{" "}
        <strong>laboratoire</strong> pour créer des médicaments et des notices. Chaque compte ne voit
        que les médicaments qu'il a créés. Les <strong>éditeurs</strong> peuvent activer des comptes
        et attribuer le rôle laboratoire ; seuls les administrateurs gèrent les rôles admin et
        éditeur.
      </p>
    </DashboardShell>
  );
}
