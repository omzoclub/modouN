import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getPlatformStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Statistiques réservées aux administrateurs");

    const [{ data: medicines }, { data: profiles }, { data: notices }, { data: scans }] =
      await Promise.all([
        context.supabase
          .from("medicines")
          .select("id, name, token, status, owner_id, created_at, published_at"),
        context.supabase
          .from("profiles")
          .select("id, full_name, organization, entity_type, account_status, created_at"),
        context.supabase.from("notices").select("id, medicine_id, language, is_published"),
        context.supabase.from("scans").select("id, medicine_id, language, created_at"),
      ]);

    const meds = medicines ?? [];
    const profs = profiles ?? [];
    const allScans = scans ?? [];
    const allNotices = notices ?? [];

    const scansByMedicine = new Map<string, number>();
    for (const s of allScans) {
      scansByMedicine.set(s.medicine_id, (scansByMedicine.get(s.medicine_id) ?? 0) + 1);
    }

    const profileById = new Map(profs.map((p) => [p.id, p]));

    const owners = new Map<
      string,
      {
        ownerId: string;
        name: string;
        entityType: string;
        status: string;
        medicines: number;
        published: number;
        scans: number;
      }
    >();
    for (const m of meds) {
      const p = profileById.get(m.owner_id);
      const entry =
        owners.get(m.owner_id) ??
        {
          ownerId: m.owner_id,
          name: p?.organization || p?.full_name || "Compte inconnu",
          entityType: p?.entity_type ?? "—",
          status: p?.account_status ?? "—",
          medicines: 0,
          published: 0,
          scans: 0,
        };
      entry.medicines += 1;
      if (m.status === "publie") entry.published += 1;
      entry.scans += scansByMedicine.get(m.id) ?? 0;
      owners.set(m.owner_id, entry);
    }

    const topMedicines = [...meds]
      .map((m) => ({
        id: m.id,
        name: m.name,
        token: m.token,
        status: m.status,
        owner: profileById.get(m.owner_id)?.organization || profileById.get(m.owner_id)?.full_name || "—",
        scans: scansByMedicine.get(m.id) ?? 0,
      }))
      .sort((a, b) => b.scans - a.scans)
      .slice(0, 10);

    const now = Date.now();
    const day = 86_400_000;
    const countSince = (ms: number) =>
      allScans.filter((s) => now - new Date(s.created_at).getTime() <= ms).length;

    const dailyScans = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(now - (29 - i) * day);
      const key = d.toISOString().slice(0, 10);
      return {
        key,
        label: d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
        count: allScans.filter((s) => (s.created_at ?? "").slice(0, 10) === key).length,
      };
    });

    const activeMedicineIds = new Set(allScans.map((s) => s.medicine_id));

    return {
      totals: {
        accounts: profs.length,
        accountsActive: profs.filter((p) => p.account_status === "actif").length,
        accountsPending: profs.filter((p) => p.account_status === "en_attente").length,
        accountsSuspended: profs.filter((p) => p.account_status === "suspendu").length,
        publishers: owners.size,
        medicines: meds.length,
        published: meds.filter((m) => m.status === "publie").length,
        drafts: meds.filter((m) => m.status === "brouillon").length,
        submitted: meds.filter((m) => m.status === "soumis").length,
        notices: allNotices.length,
        noticesPublished: allNotices.filter((n) => n.is_published).length,
        scans: allScans.length,
        scans24h: countSince(day),
        scans7d: countSince(7 * day),
        scans30d: countSince(30 * day),
        scannedMedicines: activeMedicineIds.size,
        avgScansPerMedicine: meds.length > 0 ? allScans.length / meds.length : 0,
        avgNoticesPerMedicine: meds.length > 0 ? allNotices.length / meds.length : 0,
      },
      scansByLanguage: ["fr", "wo", "en"].map((code) => ({
        code,
        count: allScans.filter((s) => s.language === code).length,
      })),
      dailyScans,
      byEntityType: Object.entries(
        profs.reduce<Record<string, number>>((acc, p) => {
          acc[p.entity_type] = (acc[p.entity_type] ?? 0) + 1;
          return acc;
        }, {}),
      ).map(([type, count]) => ({ type, count })),
      byOwner: [...owners.values()].sort((a, b) => b.medicines - a.medicines || b.scans - a.scans),
      topMedicines,
    };
  });
