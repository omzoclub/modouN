import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { getDashboardSummary } from "@/lib/medicines.functions";
import { LANGUAGES } from "@/lib/notice-shared";
import { getPlatformStats } from "@/lib/platform-stats.functions";

export const Route = createFileRoute("/_authenticated/dashboard/statistiques")({
  head: () => ({
    meta: [
      { title: "Statistiques — Espace professionnel | SPIS" },
      {
        name: "description",
        content: "Consultations de notices par langue et par période, en données anonymes.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StatsPage,
});

function StatsPage() {
  const fetchSummary = useServerFn(getDashboardSummary);
  const { data, isPending } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => fetchSummary(),
  });

  const scans = data?.scans ?? [];
  const byLang = LANGUAGES.map((l) => ({
    ...l,
    count: scans.filter((s) => s.language === l.code).length,
  }));
  const max = Math.max(1, ...byLang.map((l) => l.count));

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const key = d.toISOString().slice(0, 10);
    return {
      key,
      label: d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
      count: scans.filter((s) => (s.created_at ?? "").slice(0, 10) === key).length,
    };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  return (
    <DashboardShell title="Statistiques" description="Consultations anonymes de vos notices">
      {isPending ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-bold">Consultations par langue</h2>
            <ul className="mt-5 space-y-4">
              {byLang.map((l) => (
                <li key={l.code}>
                  <div className="flex justify-between text-sm">
                    <span>
                      {l.flag} {l.label}
                    </span>
                    <span className="font-semibold">{l.count}</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${(l.count / max) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 shadow-soft">
            <h2 className="font-bold">14 derniers jours</h2>
            <div className="mt-6 flex h-40 items-end gap-1.5">
              {days.map((d) => (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className="w-full rounded-t-md bg-secondary/70"
                    style={{ height: `${Math.max(4, (d.count / maxDay) * 100)}%` }}
                    title={`${d.label} : ${d.count}`}
                  />
                  <span className="text-[10px] text-muted-foreground">{d.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 shadow-soft lg:col-span-2">
            <h2 className="font-bold">Total</h2>
            <p className="font-display mt-2 text-4xl font-extrabold">{scans.length}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Aucune donnée personnelle n'est collectée lors des consultations.
            </p>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
