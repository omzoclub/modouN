import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clientError } from "@/lib/server-errors";

/** Medicines waiting for a pharmacist's decision (admins only, enforced by RLS). */
export const listReviewQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (!isAdmin) throw new Error("File de validation réservée aux administrateurs");

    const { data: medicines, error } = await context.supabase
      .from("medicines")
      .select("id, name, dosage, form, token, version, owner_id, submitted_at, updated_at")
      .eq("status", "soumis")
      .order("submitted_at", { ascending: true, nullsFirst: false });
    if (error) throw clientError(error);

    const ownerIds = [...new Set((medicines ?? []).map((m) => m.owner_id))];
    const ids = (medicines ?? []).map((m) => m.id);
    const [{ data: owners }, { data: notices }] = await Promise.all([
      ownerIds.length
        ? context.supabase.from("profiles").select("id, organization, full_name").in("id", ownerIds)
        : Promise.resolve({
            data: [] as { id: string; organization: string; full_name: string }[],
          }),
      ids.length
        ? context.supabase.from("notices").select("medicine_id, language").in("medicine_id", ids)
        : Promise.resolve({ data: [] as { medicine_id: string; language: string }[] }),
    ]);
    const ownerName = new Map(
      (owners ?? []).map((o) => [o.id, o.organization || o.full_name || "—"]),
    );
    const langs = new Map<string, string[]>();
    for (const n of notices ?? [])
      langs.set(n.medicine_id, [...(langs.get(n.medicine_id) ?? []), n.language]);

    return (medicines ?? []).map((m) => ({
      ...m,
      owner: ownerName.get(m.owner_id) ?? "—",
      languages: langs.get(m.id) ?? [],
    }));
  });

export const reviewMedicine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        decision: z.enum(["publie", "refuse"]),
        note: z.string().max(1000).default(""),
        version: z.string().max(20).optional(),
      })
      .refine((d) => d.decision === "publie" || d.note.trim().length > 0, {
        message: "Indiquez au laboratoire ce qu'il doit corriger.",
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("admin_review_medicine", {
      _medicine: data.id,
      _decision: data.decision,
      _note: data.note,
      _version: data.version ?? null,
    });
    if (error) throw clientError(error);
    return { ok: true };
  });
