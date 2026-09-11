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

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-display mt-2 text-3xl font-extrabold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function PlatformStats() {
  const fetchPlatform = useServerFn(getPlatformStats);
  const { data, isPending, error } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: () => fetchPlatform(),
  });

  if (isPending) return <Skeleton className="mt-10 h-72 w-full" />;
  if (error || !data) return null;

  const t = data.totals;
  const maxDay = Math.max(1, ...data.dailyScans.map((d) => d.count));
  const maxLang = Math.max(1, ...data.scansByLanguage.map((l) => l.count));

  return (
    <section className="mt-12">
      <div className="flex items-center gap-3">
        <h2 className="font-display text-xl font-extrabold">Statistiques de la plateforme</h2>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          Administrateurs
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Comptes"
          value={String(t.accounts)}
          hint={`${t.accountsActive} actifs · ${t.accountsPending} en attente · ${t.accountsSuspended} suspendus`}
        />
        <StatCard
          label="Fiches médicaments"
          value={String(t.medicines)}
          hint={`${t.published} publiées · ${t.submitted} soumises · ${t.drafts} brouillons`}
        />
        <StatCard
          label="Notices"
          value={String(t.notices)}
          hint={`${t.noticesPublished} publiées · ${t.avgNoticesPerMedicine.toFixed(1)} langues/fiche`}
        />
        <StatCard
          label="Consultations (clics QR)"
          value={String(t.scans)}
          hint={`${t.scans24h} sur 24 h · ${t.scans7d} sur 7 j · ${t.scans30d} sur 30 j`}
        />
        <StatCard label="Laboratoires publiants" value={String(t.publishers)} />
        <StatCard
          label="Fiches consultées"
          value={`${t.scannedMedicines}/${t.medicines}`}
          hint="Fiches ayant reçu au moins une consultation"
        />
        <StatCard
          label="Consultations / fiche"
          value={t.avgScansPerMedicine.toFixed(1)}
          hint="Moyenne sur l'ensemble du catalogue"
        />
        <StatCard
          label="Types d'organisme"
          value={String(data.byEntityType.length)}
          hint={data.byEntityType.map((e) => `${e.type} : ${e.count}`).join(" · ")}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <h3 className="font-bold">Consultations — 30 derniers jours</h3>
          <div className="mt-6 flex h-40 items-end gap-1">
            {data.dailyScans.map((d) => (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t-md bg-primary/70"
                  style={{ height: `${Math.max(3, (d.count / maxDay) * 100)}%` }}
                  title={`${d.label} : ${d.count}`}
                />
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {data.dailyScans[0]?.label} → {data.dailyScans[data.dailyScans.length - 1]?.label}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <h3 className="font-bold">Langues consultées</h3>
          <ul className="mt-5 space-y-4">
            {data.scansByLanguage.map((l) => {
              const meta = LANGUAGES.find((x) => x.code === l.code);
              return (
                <li key={l.code}>
                  <div className="flex justify-between text-sm">
                    <span>
                      {meta?.flag} {meta?.label ?? l.code}
                    </span>
                    <span className="font-semibold">{l.count}</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-secondary"
                      style={{ width: `${(l.count / maxLang) * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <h3 className="border-b border-border px-6 py-4 font-bold">Fiches par laboratoire</h3>
        {data.byOwner.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Aucune fiche créée pour le moment.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.byOwner.map((o) => (
              <li key={o.ownerId} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{o.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.entityType} · compte {o.status}
                  </p>
                </div>
                <span className="text-sm">
                  <strong>{o.medicines}</strong> fiche(s)
                </span>
                <span className="text-sm text-muted-foreground">{o.published} publiée(s)</span>
                <span className="text-sm">
                  <strong>{o.scans}</strong> consultation(s)
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <h3 className="border-b border-border px-6 py-4 font-bold">Fiches les plus consultées</h3>
        {data.topMedicines.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Aucune fiche pour le moment.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.topMedicines.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.owner} · code {m.token} · {m.status}
                  </p>
                </div>
                <span className="text-sm">
                  <strong>{m.scans}</strong> consultation(s)
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        Les consultations sont enregistrées de façon anonyme : aucune donnée personnelle, adresse IP
        ni durée de session n'est collectée, conformément à la politique de confidentialité.
      </p>
    </section>
  );
}

function StatsPage() {
  const access = useAccess();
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

      {access.data?.isAdmin ? <PlatformStats /> : null}
    </DashboardShell>
  );
}
