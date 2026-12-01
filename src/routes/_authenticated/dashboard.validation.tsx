import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardCheck } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { listReviewQueue } from "@/lib/review.functions";

export const Route = createFileRoute("/_authenticated/dashboard/validation")({
  head: () => ({
    meta: [
      { title: "Validation des notices — Administration | SPIS" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReviewQueuePage,
});

const LANG_LABEL: Record<string, string> = { fr: "FR", wo: "WO", en: "EN" };

function ReviewQueuePage() {
  const access = useAccess();
  const isAdmin = access.data?.isAdmin === true;
  const fetchQueue = useServerFn(listReviewQueue);
  const { data, isPending } = useQuery({
    queryKey: ["review-queue"],
    queryFn: () => fetchQueue(),
    enabled: isAdmin,
  });

  if (!access.isPending && !isAdmin) {
    return (
      <DashboardShell title="Validation">
        <p className="text-sm text-muted-foreground">
          Cette page est réservée aux administrateurs.
        </p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Validation des notices"
      description="Médicaments envoyés par les laboratoires, du plus ancien au plus récent"
    >
      {isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : !data || data.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
          <ClipboardCheck className="mx-auto size-8 text-primary" />
          <p className="mt-3 font-semibold">Aucune notice en attente</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Les nouvelles demandes apparaîtront ici.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-soft">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Médicament</th>
                <th className="px-3 py-3 font-medium">Laboratoire</th>
                <th className="px-3 py-3 font-medium">Langues</th>
                <th className="px-3 py-3 font-medium">Envoyé le</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.id} className="border-t border-border">
                  <td className="px-5 py-3">
                    <p className="font-semibold">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {[m.dosage, m.form].filter(Boolean).join(" · ")} — v{m.version}
                    </p>
                  </td>
                  <td className="px-3 py-3">{m.owner}</td>
                  <td className="px-3 py-3">
                    <div className="flex gap-1">
                      {m.languages.map((l) => (
                        <span
                          key={l}
                          className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"
                        >
                          {LANG_LABEL[l] ?? l}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {m.submitted_at ? new Date(m.submitted_at).toLocaleDateString("fr-FR") : "—"}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      to="/dashboard/medicaments/$id"
                      params={{ id: m.id }}
                      className="font-semibold text-primary hover:underline"
                    >
                      Examiner
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
